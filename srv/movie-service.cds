using { movie.db as db } from '../db/schema';

service MovieService {

    entity Movies as projection on db.Movies {
        *,
        virtual null as posterPreview : String
    } actions {
        action GenerateInvoice() returns String;
    };

    entity Ratings as projection on db.Ratings;

}