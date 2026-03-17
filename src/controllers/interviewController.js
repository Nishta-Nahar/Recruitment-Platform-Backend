const { generateInterviewReport, generateInterviewQuestions } = require("../services/aiService")
const crypto = require("crypto")
const Interview = require("../models/Interview")
const Application = require("../models/Application")
const fs = require("fs")
const path = require("path")
const pdfParse = require("pdf-parse")
const Resume = require("../models/Resume")

// ── HR sends invite ──────────────────────────────────────────────
exports.sendInvite = async (req, res) => {
    try {
        const { applicationId } = req.body

        const application = await Application.findById(applicationId)
            .populate("candidateId jobId")

        if (!application) return res.status(404).json({ error: "Application not found" })
        if (application.status !== "Shortlisted")
            return res.status(400).json({ error: "Candidate is not shortlisted" })

        const existing = await Interview.findOne({ applicationId })
        if (existing) {
            const link = `${process.env.FRONTEND_URL || "http://localhost:3000"}/interview/${existing.token}`
            return res.json({ success: true, token: existing.token, link })
        }

        const token = crypto.randomBytes(32).toString("hex")

        const interview = await Interview.create({
            applicationId,
            candidateId: application.candidateId._id,
            jobId: application.jobId._id,
            hrId: req.user.id,
            token
        })

        // Update application status
        application.status = "Interview Invited"
        await application.save()

        const link = `${process.env.FRONTEND_URL || "http://localhost:3000"}/interview/${token}`
        res.json({ success: true, token, link })

    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── Candidate: get session by token ─────────────────────────────
exports.getSession = async (req, res) => {
    try {
        const interview = await Interview.findOne({ token: req.params.token })
            .populate("candidateId", "name email")
            .populate("jobId", "jobTitle requiredSkills requiredEducation interviewDuration")

        if (!interview) return res.status(404).json({ error: "Invalid interview link" })
        if (interview.status === "completed") return res.json({ status: "completed" })
        if (interview.status === "expired") return res.json({ status: "expired" })

        const settings = await require("../models/Settings").findOne();
        
        res.json({
            status: interview.status,
            candidateName: interview.candidateId.name,
            jobTitle: interview.jobId.jobTitle,
            requiredSkills: interview.jobId.requiredSkills,
            interviewDuration: interview.jobId.interviewDuration || 30,
            interviewId: interview._id,
            fallbackQuestions: settings?.fallbackQuestions || []
        })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── Candidate: start session ─────────────────────────────────────
exports.startSession = async (req, res) => {
    try {
        const interview = await Interview.findOneAndUpdate(
            { token: req.params.token },
            { status: "started", startedAt: new Date() },
            { new: true }
        )
        res.json({ success: true, interviewId: interview._id })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── Candidate: log violation ─────────────────────────────────────
exports.logViolation = async (req, res) => {
    try {
        const { type } = req.body
        const interview = await Interview.findOne({ token: req.params.token })

        // Increment existing or push new
        const existing = interview.violations.find(v => v.type === type)
        if (existing) {
            existing.count++
        } else {
            interview.violations.push({ type, count: 1 })
        }

        interview.warningCount++

        // Auto-terminate after 10 total warnings
        if (interview.warningCount >= 10) interview.terminated = true

        await interview.save()
        res.json({ warningCount: interview.warningCount, terminated: interview.terminated })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── Candidate: complete + generate AI report ──────────────────────
exports.completeSession = async (req, res) => {
    try {
        const { answers } = req.body   // [{ question, answer }]
        const interview = await Interview.findOne({ token: req.params.token })
            .populate("jobId", "jobTitle requiredSkills")

        if (!interview) return res.status(404).json({ error: "Session not found" })

        // Call AI to generate report
        const report = await generateInterviewReport({
            jobTitle: interview.jobId.jobTitle,
            skills: interview.jobId.requiredSkills,
            answers,
            violations: interview.violations,
            warningCount: interview.warningCount
        })

        interview.status = "completed"
        interview.completedAt = new Date()
        interview.report = report
        await interview.save()

        // Update application
        await Application.findByIdAndUpdate(interview.applicationId, {
            status: "Interview Completed"
        })

        res.json({ success: true, report })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── HR: all interviews ────────────────────────────────────────────
exports.getHRInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ hrId: req.user.id })
            .populate("candidateId", "name email")
            .populate("jobId", "jobTitle")
            .sort({ createdAt: -1 })
        res.json(interviews)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── HR: single report ─────────────────────────────────────────────
exports.getReport = async (req, res) => {
    try {
        const interview = await Interview.findById(req.params.id)
            .populate("candidateId", "name email")
            .populate("jobId", "jobTitle")
        if (!interview) return res.status(404).json({ error: "Not found" })
        res.json(interview)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.getQuestions = async (req, res) => {
    try {
        const { token } = req.params
        const { jobTitle, skills, candidateName } = req.body

        console.log("📝 Getting questions for token:", token)
        console.log("JobTitle:", jobTitle, "| Skills:", skills, "| Candidate:", candidateName)

        // Get candidate's resume text
        let resumeText = ""
        try {
            console.log("🔍 Finding interview by token...")
            const interview = await Interview.findOne({ token })
            if (interview) {
                console.log("✓ Interview found. Candidate ID:", interview.candidateId)
                const resume = await Resume.findOne({ user: interview.candidateId })
                if (resume && resume.filePath) {
                    console.log("✓ Resume found at:", resume.filePath)
                    const fullPath = path.join(__dirname, "../../", resume.filePath)
                    if (fs.existsSync(fullPath)) {
                        console.log("✓ PDF file exists, parsing...")
                        const buffer = fs.readFileSync(fullPath)
                        const parsed = await pdfParse(buffer)
                        resumeText = parsed.text.slice(0, 2000)
                        console.log("✓ Resume parsed. Text length:", resumeText.length)
                    }
                }
            } else {
                console.log("⚠ Interview not found for token:", token)
            }
        } catch (err) {
            console.warn("⚠ Could not read resume, generating without it:", err.message)
        }

        console.log("🤖 Calling Gemini to generate questions...")
        const questions = await generateInterviewQuestions({
            jobTitle,
            skills,
            candidateName,
            resumeText
        })
        console.log("✓ Questions returned:", questions.length, "questions")
        res.json(questions)
    } catch (err) {
        console.error("❌ Error getting questions:", err.message)
        res.status(500).json({ error: err.message })
    }
}

// ── Candidate: my interviews ──────────────────────────────────────
exports.getCandidateInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ candidateId: req.user.id })
            .populate("jobId", "jobTitle")
            .sort({ createdAt: -1 })
        res.json(interviews)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

// ── Upload recording ──────────────────────────────────────────────
exports.uploadRecording = async (req, res) => {
    try {
        console.log("Recording upload received, file:", req.file)

        const interview = await Interview.findOneAndUpdate(
            { token: req.params.token },
            { recordingPath: `/uploads/recordings/${req.params.token}-recording.webm` },
            { new: true }
        )

        const filePath = `/uploads/recordings/${req.params.token}-recording.webm`
        console.log("Recording saved to:", filePath)

        res.json({ success: true, path: interview.recordingPath })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}