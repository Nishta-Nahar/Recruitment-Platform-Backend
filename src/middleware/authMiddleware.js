const jwt = require("jsonwebtoken")

const protect = (req, res, next) => {
    const authHeader = req.headers.authorization

    if (!authHeader) {
        return res.status(401).json({ message: "No token" })
    }

    const token = authHeader.split(" ")[1]

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
        next()
    } catch {
        res.status(401).json({ message: "Invalid token" })
    }
}

// Export both ways — old files use default, new files use { protect }
module.exports = protect
module.exports.protect = protect