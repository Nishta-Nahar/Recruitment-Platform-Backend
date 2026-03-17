const express = require("express");
const router = express.Router();
const multer = require("multer");

const { uploadResume, getMyResume, applyJobWithResume } = require("../controllers/resumeController");
const { protect } = require("../middleware/authMiddleware"); // ← destructure protect

const storage = multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    },
});

const upload = multer({ storage });

// ← replace authMiddleware with protect everywhere
router.get("/my", protect, getMyResume);
router.post("/upload", protect, upload.single("resume"), uploadResume);
router.post("/apply/:jobId", protect, upload.single("resume"), applyJobWithResume);

module.exports = router;