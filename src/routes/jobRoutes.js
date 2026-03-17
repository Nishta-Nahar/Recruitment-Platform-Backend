const express = require("express");
const router = express.Router();
const { createJobRequirement, getJobsByHR, getAllJobs } = require("../controllers/jobController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

// Routes accessible only by HR
router.post("/", authMiddleware, roleMiddleware("hr", "admin"), createJobRequirement);
router.get("/", authMiddleware, roleMiddleware("hr", "admin"), getJobsByHR);

// Routes accessible by anyone (Candidates)
router.get("/all", authMiddleware, getAllJobs);

module.exports = router;
