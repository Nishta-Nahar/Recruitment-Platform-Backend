const mongoose = require("mongoose")

const interviewSchema = new mongoose.Schema({
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Application", required: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "JobRequirement", required: true },
    hrId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    token: { type: String, unique: true, required: true },   // unique link token
    status: { type: String, enum: ["pending", "started", "completed", "expired"], default: "pending" },

    startedAt: { type: Date },
    completedAt: { type: Date },

    // Anti-cheat
    violations: [{
        type: { type: String },   // "tab_switch" | "multiple_faces" | "no_face" | "phone_detected" | "eye_movement"
        count: { type: Number, default: 1 },
        timestamp: { type: Date, default: Date.now }
    }],
    warningCount: { type: Number, default: 0 },
    terminated: { type: Boolean, default: false },

    // AI Score Report
    report: {
        communicationScore: Number,
        confidenceLevel: Number,
        stressLevel: Number,
        speakingQuality: Number,
        emotionAnalysis: { type: Map, of: Number },   // { happy: 40, neutral: 30, ... }
        overallScore: Number,
        summary: String,
        questionsAnswered: [{ question: String, answer: String, score: Number }]
    },

    recordingPath: { type: String, default: null }

}, { timestamps: true })

module.exports = mongoose.model("Interview", interviewSchema)