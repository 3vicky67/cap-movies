sap.ui.define([], function () {
    "use strict";

    return {

        imdbStars: function (value) {

            if (value === undefined || value === null) {
                return "";
            }

            const rating = Number(value);
            const stars = Math.round(rating / 2); // Convert 10 → 5 stars

            return "★".repeat(stars) + "☆".repeat(5 - stars);
        }

    };

});