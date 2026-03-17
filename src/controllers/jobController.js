const JobRequirement = require("../models/JobRequirement");

exports.createJobRequirement = async (req, res) => {
    try {
        const { jobTitle, requiredSkills, requiredEducation, atsThreshold } = req.body;

        // Create new Job Requirement
        const newJob = await JobRequirement.create({
            hrId: req.user.id,
            jobTitle,
            requiredSkills,
            requiredEducation,
            atsThreshold
        });

        res.status(201).json(newJob);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getJobsByHR = async (req, res) => {
    try {
        // Fetch jobs created by the current HR user
        const jobs = await JobRequirement.find({ hrId: req.user.id }).sort({ createdAt: -1 });
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllJobs = async (req, res) => {
    try {
        const jobs = await JobRequirement.find().sort({ createdAt: -1 }).populate("hrId", "name");
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
