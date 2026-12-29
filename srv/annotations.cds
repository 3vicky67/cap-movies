using MovieService from './movie-service';

annotate MovieService.Movies with @(

    UI.HeaderInfo : {
        TypeName       : 'Movie',
        TypeNamePlural : 'Movies',
        Title : {
            $Type : 'UI.DataField',
            Value : title
        },
        ImageUrl : posterPreview
    },

    UI.SelectionFields : [
        title,
        director,
        leadActor
    ],

    UI.LineItem : [

        {
            $Type : 'UI.DataField',
            Label : 'Poster',
            Value : posterPreview
        },

        {
            $Type : 'UI.DataField',
            Label : 'Movie Title',
            Value : title
        },

        {
            $Type : 'UI.DataField',
            Label : 'Release Date',
            Value : releaseDate
        },

        {
            $Type : 'UI.DataField',
            Label : 'Lead Actor',
            Value : leadActor
        },

        {
            $Type : 'UI.DataField',
            Label : 'Director',
            Value : director
        }

    ],

    UI.FieldGroup #FilmDetails : {

        Data : [

            {
                $Type : 'UI.DataField',
                Label : 'Movie Title',
                Value : title
            },

            {
                $Type : 'UI.DataField',
                Label : 'Release Date',
                Value : releaseDate
            },

            {
                $Type : 'UI.DataField',
                Label : 'Lead Actor',
                Value : leadActor
            },

            {
                $Type : 'UI.DataField',
                Label : 'Director',
                Value : director
            },

            {
                $Type : 'UI.DataField',
                Label : 'Music Composer',
                Value : musicComposer
            },

            {
                $Type : 'UI.DataField',
                Label : 'Story',
                Value : story
            },

            {
                $Type : 'UI.DataField',
                Label : 'Poster URL',
                Value : posterUrl,
                ![@UI.Hidden] : IsActiveEntity
            },

            {
                $Type : 'UI.DataField',
                Label : 'Sound Track',
                Value : soundtrack
            },

            {
                $Type : 'UI.DataField',
                Label : 'Generated Invoice',
                Value : invoiceFile
            }

        ]
    },

    UI.Facets : [

        {
            $Type : 'UI.ReferenceFacet',
            ID    : 'FilmDetails',
            Label : 'Film Details',
            Target: '@UI.FieldGroup#FilmDetails'
        },

        {
            $Type  : 'UI.ReferenceFacet',
            ID     : 'Ratings',
            Label  : 'Ratings & Box Office',
            Target : 'ratings/@UI.LineItem'
        }

    ]

);

annotate MovieService.Ratings with @(

    UI.HeaderInfo : {
        TypeName       : 'Rating',
        TypeNamePlural : 'Ratings',
        Title : {
            $Type : 'UI.DataField',
            Value : imdbRating
        }
    },

    UI.FieldGroup #RatingDetails : {

        Data : [

            {
                $Type : 'UI.DataField',
                Label : 'IMDb Rating',
                Value : imdbRating
            },

            {
                $Type : 'UI.DataField',
                Label : 'Budget',
                Value : budget
            },

            {
                $Type : 'UI.DataField',
                Label : 'Box Office Collection',
                Value : boxOffice
            },

            {
                $Type : 'UI.DataField',
                Label : 'OTT & Satellite Rights',
                Value : ottRights
            },

            {
                $Type : 'UI.DataField',
                Label : 'Box Office Verdict',
                Value : verdict,
                Criticality : criticality
            },

            {
                $Type : 'UI.DataField',
                Label : 'Story & Screenplay',
                Value : storyRating
            }

        ]
    },

    UI.Facets : [

        {
            $Type : 'UI.ReferenceFacet',
            Label : 'Ratings & Box Office',
            Target : '@UI.FieldGroup#RatingDetails'
        }

    ],

    UI.LineItem : [

        {
            $Type : 'UI.DataField',
            Label : 'IMDb Rating',
            Value : imdbRating
        },

        {
            $Type : 'UI.DataField',
            Label : 'IMDb Stars',
            Value : imdbStars
       },

        {
            $Type : 'UI.DataField',
            Label : 'Budget',
            Value : budget
        },

        {
            $Type : 'UI.DataField',
            Label : 'Box Office Collection',
            Value : boxOffice
        },

        {
            $Type : 'UI.DataField',
            Label : 'OTT & Satellite Rights',
            Value : ottRights
        },

        {
            $Type : 'UI.DataField',
            Label : 'Box Office Verdict',
            Value : verdict,
            Criticality : criticality
        },

        {
            $Type : 'UI.DataField', 
   	    Label : 'Story & Screenplay', 
    	    Value : storyRating,
           Criticality : storyCriticality 
       }

    ]

);

annotate MovieService.Movies with {
    posterUrl           @UI.Hidden: IsActiveEntity;
    posterPreview       @UI.IsImageURL: true @UI.HiddenFilter: true @Common.FieldControl: #ReadOnly;
    soundtrackMediaType @UI.Hidden: true;
    invoiceMediaType    @UI.Hidden: true;
    invoiceFile         @Common.FieldControl: #ReadOnly;
};