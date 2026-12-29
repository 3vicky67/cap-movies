sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"movie/movieui/test/integration/pages/MoviesList",
	"movie/movieui/test/integration/pages/MoviesObjectPage",
	"movie/movieui/test/integration/pages/RatingsObjectPage"
], function (JourneyRunner, MoviesList, MoviesObjectPage, RatingsObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('movie/movieui') + '/test/flpSandbox.html#moviemovieui-tile',
        pages: {
			onTheMoviesList: MoviesList,
			onTheMoviesObjectPage: MoviesObjectPage,
			onTheRatingsObjectPage: RatingsObjectPage
        },
        async: true
    });

    return runner;
});

