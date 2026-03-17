const User = require("../models/User")
const JobRequirement = require("../models/JobRequirement")
const Application = require("../models/Application")
const Interview = require("../models/Interview")
const Settings = require("../models/Settings")

exports.getStats = async (req, res) => {
    try {
        const users = await User.countDocuments()
        const jobs = await JobRequirement.countDocuments()
        const applications = await Application.countDocuments()
        const interviews = await Interview.countDocuments()
        
        res.json({ users, jobs, applications, interviews })
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 })
        res.json(users)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body
        const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password")
        if (!user) return res.status(404).json({ message: "User not found" })
        res.json(user)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.updateUserStatus = async (req, res) => {
    try {
        const { isActive } = req.body
        const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true }).select("-password")
        if (!user) return res.status(404).json({ message: "User not found" })
        res.json(user)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.getSettings = async (req, res) => {
    try {
        let settings = await Settings.findOne()
        if (!settings) settings = await Settings.create({})
        res.json(settings)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}

exports.updateSettings = async (req, res) => {
    try {
        let settings = await Settings.findOne()
        if (!settings) {
            settings = await Settings.create(req.body)
        } else {
            Object.assign(settings, req.body)
            await settings.save()
        }
        res.json(settings)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
}
