const express = require("express");
const router = express.Router();
const { getHRApplications, getCandidateApplications } = require("../controllers/applicationController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

// HR Endpoints
router.get("/hr/all", authMiddleware, roleMiddleware("hr", "admin"), require("../controllers/applicationController").getAllHRApplications);
router.get("/hr/:jobId", authMiddleware, roleMiddleware("hr", "admin"), getHRApplications);

// Candidate Endpoint
router.get("/candidate", authMiddleware, roleMiddleware("candidate"), getCandidateApplications);

module.exports = router;
