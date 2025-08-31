const mongoose = require('mongoose');

const MovieSchema = new mongoose.Schema({
    tmdbId: { type: Number, unique: true },
    title: String,
    year: String,
    category: String,
    poster: String,
    overview: String
}, { timestamps: true });

module.exports = mongoose.model('Movie', MovieSchema);
