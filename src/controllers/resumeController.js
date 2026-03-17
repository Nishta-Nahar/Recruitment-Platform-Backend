const Resume = require("../models/Resume");
const JobRequirement = require("../models/JobRequirement");
const Application = require("../models/Application");
const fs = require("fs");
const pdfParse = require("pdf-parse");

// Upload resume
const uploadResume = async (req, res) => {
    try {
        const resume = new Resume({
            user: req.user.id,
            fileName: req.file.filename,
            filePath: `/uploads/${req.file.filename}`,
        });

        await resume.save();

        res.json({
            message: "Resume uploaded successfully",
            resume,
        });
    } catch (error) {
        res.status(500).json({ message: "Upload failed" });
    }
};

// Get logged-in user's resume
const getMyResume = async (req, res) => {
    try {
        const resume = await Resume.findOne({ user: req.user.id });

        if (!resume) {
            return res.json({ message: "No resume uploaded" });
        }

        res.json(resume);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

// Apply for Job with Resume Parsing (ATS Logic)
const applyJobWithResume = async (req, res) => {
    try {
        const { jobId } = req.params;

        const job = await JobRequirement.findById(jobId);
        if (!job) {
            return res.status(404).json({ message: "Job not found" });
        }

        const resumePath = req.file.path;
        const resumeUrl = `/uploads/${req.file.filename}`;

        const resume = new Resume({
            user: req.user.id,
            fileName: req.file.filename,
            filePath: resumeUrl,
        });
        await resume.save();

        // Parse PDF
        const dataBuffer = fs.readFileSync(resumePath);
        const parsedData = await pdfParse(dataBuffer);
        const resumeText = parsedData.text.toLowerCase();

        // ATS Matching
        const matchedSkills = [];
        const missingSkills = [];
        let score = 0;

        job.requiredSkills.forEach(skill => {
            if (resumeText.includes(skill.toLowerCase())) {
                matchedSkills.push(skill);
                score++;
            } else {
                missingSkills.push(skill);
            }
        });

        const atsScore = job.requiredSkills.length > 0
            ? Math.round((score / job.requiredSkills.length) * 100)
            : 100;

        const settings = await require("../models/Settings").findOne();
        const defaultThreshold = settings ? settings.atsKeywordsStrictness : 50;
        const status = atsScore >= (job.atsThreshold || defaultThreshold) ? "Shortlisted" : "Rejected";

        const application = new Application({
            candidateId: req.user.id,
            jobId: job._id,
            resumeUrl,
            atsScore,
            matchedSkills,
            missingSkills,
            status
        });

        await application.save();

        res.json({
            message: "Application processed",
            application
        });
    } catch (error) {
        res.status(500).json({ message: "ATS processing failed", error: error.message });
    }
};

module.exports = { uploadResume, getMyResume, applyJobWithResume };