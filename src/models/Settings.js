const mongoose = require("mongoose");

const SettingsSchema = new mongoose.Schema({
    atsKeywordsStrictness: {
        type: Number,
        default: 50
    },
    fallbackQuestions: {
        type: [String],
        default: [
            "Tell me about yourself.",
            "What are your key technical skills?",
            "Describe a challenging project you worked on.",
            "Why are you interested in this role?",
            "Where do you see yourself in 3 years?",
            "Do you have any questions for us?"
        ]
    }
}, { timestamps: true });

module.exports = mongoose.model("Settings", SettingsSchema);
