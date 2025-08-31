const express = require('express');
const router = express.Router();
const axios = require('axios');
const Movie = require('../models/Movie');

const TMDB_API_KEY = process.env.TMDB_API_KEY;


router.get('/', async (req, res) => {
    const movies = await Movie.find().sort({ createdAt: -1 });
    res.json(movies);
});


router.get('/:tmdbId/trailer', async (req, res) => {
    try {
        const tmdbId = req.params.tmdbId;
        const response = await axios.get(`https://api.themoviedb.org/3/movie/${tmdbId}/videos?api_key=${TMDB_API_KEY}&language=tr-TR`);
        const videos = response.data.results;
        
        const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
        if(trailer){
            res.json({ url: `https://www.youtube.com/embed/${trailer.key}` });
        } else {
            res.status(404).json({ message: 'Trailer bulunamadı' });
        }
    } catch(err){
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
