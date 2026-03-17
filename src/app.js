const express = require("express")
const cors = require("cors")
const path = require("path")

const authRoutes = require("./routes/authRoutes")
const resumeRoutes = require("./routes/resumeRoutes")
const jobRoutes = require("./routes/jobRoutes")
const applicationRoutes = require("./routes/applicationRoutes")
const interviewRoutes = require("./routes/interviewRoutes")
const adminRoutes = require("./routes/adminRoutes")
const app = express()

app.use(cors())
app.use(express.json())

// API routes
app.use("/api/auth", authRoutes)
app.use("/api/resume", resumeRoutes)
app.use("/api/jobs", jobRoutes)
app.use("/api/applications", applicationRoutes)
app.use("/api/interview", interviewRoutes)
app.use("/api/admin", adminRoutes)
// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")))

module.exports = app