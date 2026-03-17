const express = require("express")
const router = express.Router()
const { protect } = require("../middleware/authMiddleware")
const authorizeRoles = require("../middleware/roleMiddleware")
const ctrl = require("../controllers/interviewController")
const multer = require("multer")
const path = require("path")
const fs = require("fs")

// Ensure recordings directory exists
const recordingsDir = path.join(__dirname, "../../uploads/recordings")
if (!fs.existsSync(recordingsDir)) fs.mkdirSync(recordingsDir, { recursive: true })

const storage = multer.diskStorage({
    destination: recordingsDir,
    filename: (req, file, cb) => cb(null, `${req.params.token}-recording.webm`)
})

const upload = multer({
    storage,
    limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
    fileFilter: (req, file, cb) => {
        // Accept any video mimetype
        if (file.mimetype.startsWith("video/")) {
            cb(null, true)
        } else {
            cb(new Error("Only video files are allowed"))
        }
    }
})

router.post("/invite", protect, authorizeRoles("hr"), ctrl.sendInvite)
router.get("/session/:token", ctrl.getSession)
router.patch("/session/:token/start", ctrl.startSession)
router.post("/session/:token/violation", ctrl.logViolation)
router.post("/session/:token/complete", ctrl.completeSession)
router.post("/session/:token/upload-recording", upload.single("recording"), ctrl.uploadRecording)
router.get("/hr/all", protect, authorizeRoles("hr"), ctrl.getHRInterviews)
router.get("/my", protect, authorizeRoles("candidate"), ctrl.getCandidateInterviews)
router.get("/report/:id", protect, authorizeRoles("hr"), ctrl.getReport)
router.post("/questions/:token", ctrl.getQuestions)

module.exports = router