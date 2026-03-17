const Application = require("../models/Application");
const Interview = require("../models/Interview");
const JobRequirement = require("../models/JobRequirement");

exports.getAllHRApplications = async (req, res) => {
    try {
        const jobs = await JobRequirement.find({ hrId: req.user.id });
        const jobIds = jobs.map(j => j._id);

        const applications = await Application.find({ jobId: { $in: jobIds } })
            .populate("candidateId", "name email")
            .populate("jobId", "jobTitle")
            .sort({ atsScore: -1 });

        const enrichedApplications = await Promise.all(applications.map(async (app) => {
            const appObj = app.toObject();
            const interview = await Interview.findOne({ applicationId: appObj._id });
            if (interview) {
                appObj.interviewId = interview._id;
                appObj.interviewToken = interview.token;
                appObj.interviewLink = `${process.env.FRONTEND_URL || "http://localhost:3000"}/interview/${interview.token}`;
                if (interview.report) appObj.overallScore = interview.report.overallScore;
            }
            return appObj;
        }));

        res.json(enrichedApplications);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getHRApplications = async (req, res) => {
    try {
        const { jobId } = req.params;

        // Fetch applications for the given job that are shortlisted or applied
        // and populate candidate details. We limit this to HR endpoints later.
        const applications = await Application.find({ jobId })
            .populate("candidateId", "name email")
            .sort({ atsScore: -1 });

        const enrichedApplications = await Promise.all(applications.map(async (app) => {
            const appObj = app.toObject();
            if (appObj.status === "Interview Invited" || appObj.status === "Interview Completed") {
                const interview = await Interview.findOne({ applicationId: appObj._id });
                if (interview) {
                    appObj.interviewToken = interview.token;
                    appObj.interviewLink = `${process.env.FRONTEND_URL || "http://localhost:3000"}/interview/${interview.token}`;
                }
            }
            return appObj;
        }));

        res.json(enrichedApplications);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getCandidateApplications = async (req, res) => {
    try {
        // Fetch applications for the logged in candidate
        const applications = await Application.find({ candidateId: req.user.id })
            .populate("jobId", "jobTitle")
            .sort({ appliedAt: -1 });

        res.json(applications);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
