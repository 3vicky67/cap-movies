const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

module.exports = cds.service.impl(async function () {
    const { Movies, Ratings } = this.entities;

    // ==========================================
    // ON READ: Calculate Criticality dynamically
    // This ensures colors show up immediately for CSV seeded data
    // ==========================================
    this.after('READ', 'Ratings', (each) => {
        if (!each) return;

        // Calculate Story Criticality on the fly
        if (each.storyRating) {
            const sRating = each.storyRating.toUpperCase().trim();
            if (sRating.includes('EXCELLENT') || sRating.includes('OUTSTANDING')) {
                each.storyCriticality = 5; 
            } else if (sRating.includes('GOOD') || sRating.includes('NICE')) {
                each.storyCriticality = 3; 
            } else if (sRating.includes('AVERAGE') || sRating.includes('OKAY')) {
                each.storyCriticality = 2; 
            } else if (sRating.includes('POOR') || sRating.includes('BAD') || sRating.includes('TERRIBLE')) {
                each.storyCriticality = 1; 
            } else {
                each.storyCriticality = 0; 
            }
        }

        // Optional but recommended: Calculate Verdict Criticality on the fly too!
        if (each.verdict) {
            const v = each.verdict.toUpperCase().trim();
            if (v === 'INDUSTRY HIT' || v === 'BLOCKBUSTER') {
                each.criticality = 5; 
            } else if (v === 'SUPER HIT' || v === 'HIT') {
                each.criticality = 3; 
            } else if (v === 'FLOP') {
                each.criticality = 1; 
            }
        }
    });

    // ==========================================
    // POSTER PREVIEW (Virtual image URL projection)
    // ==========================================
    const readTargets = Movies.drafts ? [Movies, Movies.drafts] : [Movies];
    this.before('READ', readTargets, (req) => {
        const cols = req.query?.SELECT?.columns;
        if (!Array.isArray(cols) || cols.includes('*')) return;
        const hasPreview = cols.some(c => c.ref?.[0] === 'posterPreview');
        const hasPosterUrl = cols.some(c => c.ref?.[0] === 'posterUrl');
        if (hasPreview && !hasPosterUrl) {
            cols.push({ ref: ['posterUrl'] });
        }
    });

    this.after('READ', readTargets, (each) => {
        if (each && 'posterUrl' in each) {
            each.posterPreview = each.posterUrl;
        }
    });

    // ==========================================
    // SOUNDTRACK METADATA (Slug, MediaType & Cleanup)
    // ==========================================
    const mediaTargets = Movies.drafts ? [Movies, Movies.drafts] : [Movies];
    this.before(['CREATE', 'UPDATE'], mediaTargets, (req) => {
        if (!req.data || !('soundtrack' in req.data)) return;

        if (req.data.soundtrack === null) {
            req.data.soundtrackMediaType = null;
            req.data.soundtrackFileName = null;
            return;
        }

        if (!req.data.soundtrackMediaType) {
            const contentType = req.headers?.['content-type'] || req.req?.get?.('content-type');
            if (contentType && !contentType.includes('multipart') && !contentType.includes('application/json')) {
                req.data.soundtrackMediaType = contentType;
            }
        }

        const slug = req.headers?.slug || req.req?.get?.('slug');
        if (slug && !req.data.soundtrackFileName) {
            try {
                req.data.soundtrackFileName = decodeURIComponent(slug);
            } catch {
                req.data.soundtrackFileName = slug;
            }
        }
    });

    // ==========================================
    // MOVIE VALIDATION
    // ==========================================
    this.before(['CREATE', 'UPDATE'], Movies, async (req) => {
        if (req.event === 'UPDATE' && req.req?._query?._propertyAccess === 'soundtrack') {
            return;
        }

        const movie = req.data;

        if (!movie.title || movie.title.trim() === "") req.error(400, "Movie Title is mandatory.");
        if (!movie.leadActor || movie.leadActor.trim() === "") req.error(400, "Lead Actor is mandatory.");
        if (!movie.director || movie.director.trim() === "") req.error(400, "Director is mandatory.");
        if (!movie.musicComposer || movie.musicComposer.trim() === "") req.error(400, "Music Composer is mandatory.");
        if (!movie.story || movie.story.trim() === "") req.error(400, "Story cannot be empty.");

        if (movie.ratings && Array.isArray(movie.ratings)) {
            for (const rating of movie.ratings) {
                
                if (req.event === 'UPDATE' && rating.ID) {
                    const existing = await SELECT.one.from(req.target.elements.ratings.target).where({ ID: rating.ID });
                    if (existing) {
                        rating.budget = rating.budget ?? existing.budget;
                        rating.boxOffice = rating.boxOffice ?? existing.boxOffice;
                        rating.storyRating = rating.storyRating ?? existing.storyRating;
                        rating.imdbRating = rating.imdbRating ?? existing.imdbRating;
                        rating.ottRights = rating.ottRights ?? existing.ottRights;
                    }
                }

                if (rating.imdbRating == null) req.error(400, "IMDb Rating is mandatory.");
                if (rating.imdbRating < 0 || rating.imdbRating > 10) req.error(400, "IMDb Rating must be between 0 and 10.");
                if (rating.budget == null) req.error(400, "Budget is mandatory.");
                if (Number(rating.budget) <= 0) req.error(400, "Budget must be greater than 0.");
                if (rating.boxOffice == null) req.error(400, "Box Office Collection is mandatory.");
                if (Number(rating.boxOffice) < 0) req.error(400, "Box Office Collection cannot be negative.");
                if (rating.ottRights == null) req.error(400, "OTT & Satellite Rights is mandatory.");
                if (Number(rating.ottRights) < 0) req.error(400, "OTT & Satellite Rights cannot be negative.");
                if (!rating.storyRating || rating.storyRating.trim() === "") req.error(400, "Story & Screenplay Rating is mandatory.");

                // --- IMDB STARS ---
                const imdb = Number(rating.imdbRating);
                if (imdb >= 9) rating.imdbStars = "⭐⭐⭐⭐⭐";
                else if (imdb >= 8) rating.imdbStars = "⭐⭐⭐⭐☆";
                else if (imdb >= 7) rating.imdbStars = "⭐⭐⭐☆☆";
                else if (imdb >= 5) rating.imdbStars = "⭐⭐☆☆☆";
                else rating.imdbStars = "⭐☆☆☆☆";

                // --- STORY CRITICALITY LOGIC (SAVING) ---
                if (rating.storyRating) {
                    const sRating = rating.storyRating.toUpperCase().trim();
                    if (sRating.includes('EXCELLENT') || sRating.includes('OUTSTANDING')) rating.storyCriticality = 5;
                    else if (sRating.includes('GOOD') || sRating.includes('NICE')) rating.storyCriticality = 3;
                    else if (sRating.includes('AVERAGE') || sRating.includes('OKAY')) rating.storyCriticality = 2;
                    else if (sRating.includes('POOR') || sRating.includes('BAD') || sRating.includes('TERRIBLE')) rating.storyCriticality = 1;
                    else rating.storyCriticality = 0;
                }

                // --- VERDICT CALCULATION ---
                if (rating.budget != null && rating.boxOffice != null) {
                    const budget = Number(rating.budget);
                    const boxOffice = Number(rating.boxOffice);

                    if (boxOffice < budget) {
                        rating.verdict = "FLOP";
                        rating.criticality = 1;
                    } else {
                        const ratio = boxOffice / budget;
                        if (ratio >= 5) {
                            rating.verdict = "INDUSTRY HIT";
                            rating.criticality = 5; 
                        } else if (ratio >= 3) {
                            rating.verdict = "BLOCKBUSTER";
                            rating.criticality = 5; 
                        } else if (ratio >= 2) {
                            rating.verdict = "SUPER HIT";
                            rating.criticality = 3; 
                        } else {
                            rating.verdict = "HIT";
                            rating.criticality = 3; 
                        }
                    }
                }
            }
        }
    });

    // ==========================================
    // RATINGS VALIDATION (Direct Edit)
    // ==========================================
    this.before(['CREATE', 'UPDATE'], Ratings, async (req) => {
        const rating = req.data;

        if (req.event === 'UPDATE' && rating.ID) {
            const existing = await SELECT.one.from(req.target).where({ ID: rating.ID });
            if (existing) {
                rating.budget = rating.budget ?? existing.budget;
                rating.boxOffice = rating.boxOffice ?? existing.boxOffice;
                rating.storyRating = rating.storyRating ?? existing.storyRating;
                rating.imdbRating = rating.imdbRating ?? existing.imdbRating;
                rating.ottRights = rating.ottRights ?? existing.ottRights;
            }
        }

        if (rating.imdbRating == null) req.error(400, "IMDb Rating is mandatory.");
        if (rating.imdbRating < 0 || rating.imdbRating > 10) req.error(400, "IMDb Rating must be between 0 and 10.");
        if (rating.budget == null) req.error(400, "Budget is mandatory.");
        if (Number(rating.budget) <= 0) req.error(400, "Budget must be greater than 0.");
        if (rating.boxOffice == null) req.error(400, "Box Office Collection is mandatory.");
        if (Number(rating.boxOffice) < 0) req.error(400, "Box Office Collection cannot be negative.");
        if (rating.ottRights == null) req.error(400, "OTT & Satellite Rights is mandatory.");
        if (Number(rating.ottRights) < 0) req.error(400, "OTT & Satellite Rights cannot be negative.");
        if (!rating.storyRating || rating.storyRating.trim() === "") req.error(400, "Story & Screenplay Rating is mandatory.");

        if (rating.storyRating) {
            const sRating = rating.storyRating.toUpperCase().trim();
            if (sRating.includes('EXCELLENT') || sRating.includes('OUTSTANDING')) rating.storyCriticality = 5;
            else if (sRating.includes('GOOD') || sRating.includes('NICE')) rating.storyCriticality = 3;
            else if (sRating.includes('AVERAGE') || sRating.includes('OKAY')) rating.storyCriticality = 2;
            else if (sRating.includes('POOR') || sRating.includes('BAD') || sRating.includes('TERRIBLE')) rating.storyCriticality = 1;
            else rating.storyCriticality = 0;
        }

        const imdb = Number(rating.imdbRating);
        if (imdb >= 9) rating.imdbStars = "⭐⭐⭐⭐⭐";
        else if (imdb >= 8) rating.imdbStars = "⭐⭐⭐⭐☆";
        else if (imdb >= 7) rating.imdbStars = "⭐⭐⭐☆☆";
        else if (imdb >= 5) rating.imdbStars = "⭐⭐☆☆☆";
        else rating.imdbStars = "⭐☆☆☆☆";

        if (rating.budget != null && rating.boxOffice != null) {
            const budget = Number(rating.budget);
            const boxOffice = Number(rating.boxOffice);

            if (boxOffice < budget) {
                rating.verdict = "FLOP";
                rating.criticality = 1;
            } else {
                const ratio = boxOffice / budget;
                if (ratio >= 5) {
                    rating.verdict = "INDUSTRY HIT";
                    rating.criticality = 5;
                } else if (ratio >= 3) {
                    rating.verdict = "BLOCKBUSTER";
                    rating.criticality = 5;
                } else if (ratio >= 2) {
                    rating.verdict = "SUPER HIT";
                    rating.criticality = 3;
                } else {
                    rating.verdict = "HIT";
                    rating.criticality = 3;
                }
            }
        }
    });

    // ==========================================
    // GENERATE INVOICE
    // ==========================================
    this.on('GenerateInvoice', Movies, async (req) => {
        const param = req.params?.[0];
        const movieID = typeof param === 'object' ? param?.ID : param;
        const isDraft = typeof param === 'object' && param?.IsActiveEntity === false;

        if (!movieID) return req.error(400, "Movie ID could not be determined.");

        const movieTarget = (isDraft && Movies.drafts) ? Movies.drafts : Movies;
        const ratingTarget = (isDraft && Ratings.drafts) ? Ratings.drafts : Ratings;

        let movie = await SELECT.one.from(movieTarget).where({ ID: movieID });
        if (!movie && isDraft) {
            movie = await SELECT.one.from(Movies).where({ ID: movieID });
        }
        if (!movie) return req.error(404, "Movie not found.");

        let rating = await SELECT.one.from(ratingTarget).where({ movie_ID: movie.ID });
        if (!rating && isDraft) {
            rating = await SELECT.one.from(Ratings).where({ movie_ID: movie.ID });
        }

        const invoice = `
========================================
           MOVIE DETAILS
========================================
Movie Title      : ${movie.title || "N/A"}
Release Date     : ${movie.releaseDate || "N/A"}
Lead Actor       : ${movie.leadActor || "N/A"}
Director         : ${movie.director || "N/A"}
Music Composer   : ${movie.musicComposer || "N/A"}
Story            : ${movie.story || "N/A"}
Language         : ${movie.language || "N/A"}
Duration         : ${movie.duration ?? "N/A"} Minutes
Genre            : ${movie.genre || "N/A"}

========================================
        BOX OFFICE AND RATINGS
========================================
IMDb Rating          : ${rating?.imdbRating ?? "N/A"}
IMDb Stars           : ${rating?.imdbStars || "N/A"}
Budget               : ${rating?.budget ?? "N/A"}
Box Office           : ${rating?.boxOffice ?? "N/A"}
OTT Rights           : ${rating?.ottRights ?? "N/A"}
Box Office Verdict   : ${rating?.verdict || "N/A"}
Story Rating         : ${rating?.storyRating || "N/A"}

========================================
       GENERATED BY SAP CAP
========================================
`;

        const safeTitle = (movie.title || "Movie").trim().replace(/\s+/g, "_");
        const invoiceFileName = `Invoice_${safeTitle}.txt`;
        await UPDATE(movieTarget).set({
            invoiceFile: Buffer.from(invoice, "utf8"),
            invoiceMediaType: "text/plain",
            invoiceFileName
        }).where({ ID: movie.ID });

        // Return the text directly to the frontend
        return invoice;
    });
});