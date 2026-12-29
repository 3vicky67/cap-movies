namespace movie.db;

using { cuid, managed } from '@sap/cds/common';

@odata.draft.enabled
entity Movies : cuid, managed {

    title           : String(100);

    releaseDate     : Date;

    leadActor       : String(100);

    director        : String(100);

    musicComposer   : String(100);

    story           : String(500);

    language        : String(30);

    duration        : Integer;

    genre           : String(50);

    posterUrl       : String;

    soundtrack          : LargeBinary
                            @Core.MediaType                  : soundtrackMediaType
                            @Core.ContentDisposition.Filename: soundtrackFileName
                            @Core.ContentDisposition.Type    : 'inline'
                            @Core.AcceptableMediaTypes       : ['audio/*'];

    soundtrackMediaType : String @Core.IsMediaType;

    soundtrackFileName  : String;

    invoiceFile         : LargeBinary
                            @Core.MediaType                  : invoiceMediaType
                            @Core.ContentDisposition.Filename: invoiceFileName
                            @Core.ContentDisposition.Type    : 'attachment';

    invoiceMediaType    : String @Core.IsMediaType;

    invoiceFileName     : String;

    ratings         : Composition of many Ratings
                        on ratings.movie = $self;

}

entity Ratings : cuid, managed {

    movie           : Association to Movies;

    imdbRating      : Decimal(3,1);

    imdbStars       : String(10);   

    budget          : Decimal(15,2);

    boxOffice       : Decimal(15,2);

    ottRights       : Decimal(15,2);

    verdict         : String(20);

    storyRating     : String(20);

    criticality     : Integer;

    storyCriticality: Integer;

}