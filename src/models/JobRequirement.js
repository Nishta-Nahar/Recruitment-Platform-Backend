const mongoose = require("mongoose");

const jobRequirementSchema = new mongoose.Schema({
    hrId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    jobTitle: {
        type: String,
        required: true
    },
    requiredSkills: {
        type: [String],
        required: true
    },
    requiredEducation: {
        type: String,
        required: true
    },
    atsThreshold: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    interviewDuration: { 
        type: Number, 
        default: 30 
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("JobRequirement", jobRequirementSchema);
