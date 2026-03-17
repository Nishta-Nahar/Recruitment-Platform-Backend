const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema({
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    jobId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "JobRequirement",
        required: true
    },
    resumeUrl: {
        type: String,
        required: true
    },
    atsScore: {
        type: Number,
        required: true
    },
    matchedSkills: {
        type: [String],
        default: []
    },
    missingSkills: {
        type: [String],
        default: []
    },
    status: {
        type: String,
        enum: ["Pending", "Shortlisted", "Rejected", "Interview Invited", "Interview Completed"],
        default: "Pending"
    },
    appliedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Application", applicationSchema);
