const express = require("express")
const router = express.Router()
const { protect } = require("../middleware/authMiddleware")
const authorizeRoles = require("../middleware/roleMiddleware")
const ctrl = require("../controllers/adminController")

router.get("/stats", protect, authorizeRoles("admin"), ctrl.getStats)
router.get("/users", protect, authorizeRoles("admin"), ctrl.getUsers)
router.patch("/users/:id/role", protect, authorizeRoles("admin"), ctrl.updateUserRole)
router.patch("/users/:id/status", protect, authorizeRoles("admin"), ctrl.updateUserStatus)

router.get("/settings", protect, authorizeRoles("admin"), ctrl.getSettings)
router.put("/settings", protect, authorizeRoles("admin"), ctrl.updateSettings)

module.exports = router
