require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
const Movie = require('./models/Movie');
const movieRoutes = require('./routes/movies');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));


const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const TMDB_API_KEY = process.env.TMDB_API_KEY;


mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log("✅ MongoDB connected"))
.catch(err => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
});


app.use('/api/movies', movieRoutes);


app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});


const GENRES = {
    28: "action",
    12: "adventure",
    16: "animation",
    35: "comedy",
    80: "crime",
    18: "drama",
    27: "horror",
    10749: "romance",
    878: "sci-fi",
    53: "thriller",
    10752: "war",
    37: "western"
};


async function fetchAndStoreMovies(page = 1, maxPage = 20) {
    try {
      
        const popularResp = await axios.get(
            `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&language=tr-TR&page=${page}`
        );

        const popularMovies = popularResp.data.results;

        
        const genresToEnsure = [35, 18]; 
        let genreMovies = [];
        for (const genreId of genresToEnsure) {
            const resp = await axios.get(
                `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&language=tr-TR&with_genres=${genreId}&page=${page}`
            );
            genreMovies = genreMovies.concat(resp.data.results);
        }

       
        const allMovies = [...popularMovies, ...genreMovies];
        const uniqueMovies = [];
        const seen = new Set();
        for (const m of allMovies) {
            if (!seen.has(m.id)) {
                uniqueMovies.push(m);
                seen.add(m.id);
            }
        }

        
        for (const m of uniqueMovies) {
            const exists = await Movie.findOne({ tmdbId: m.id });
            if (exists) continue;

            const movieGenres = m.genre_ids.map(id => GENRES[id]).filter(Boolean);

            const movie = new Movie({
                tmdbId: m.id,
                title: m.title,
                year: m.release_date ? m.release_date.split("-")[0] : "",
                category: movieGenres.length ? movieGenres : ["other"],
                poster: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : "",
                overview: m.overview
            });

            await movie.save();
        }

        console.log(`✅ Sayfa ${page} tamamlandı. ${uniqueMovies.length} film kaydedildi.`);

        if (page < maxPage) {
            await new Promise(resolve => setTimeout(resolve, 1500)); // rate limit önlemi
            await fetchAndStoreMovies(page + 1, maxPage);
        }

    } catch (err) {
        console.error("❌ Hata:", err.message);
    }
}


(async () => {
    await fetchAndStoreMovies(1, 50); // 20 sayfa çek
})();


app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
