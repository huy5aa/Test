// Admin REST API routes
const express = require("express")
const router = express.Router()
const config = require("../../common/config")
const logger = require("../utils/logger")
const stats = require("../utils/stats")

// Middleware: Check admin token
function checkAdminToken(req, res, next) {
  const token = req.query.token || req.get("x-admin-token")
  if (token !== config.ADMIN_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" })
  }
  next()
}

// GET /admin/api/logs - Retrieve last 100 chat logs
router.get("/api/logs", checkAdminToken, (req, res) => {
  try {
    const logs = logger.readLogs().slice(-100)
    res.json({ logs })
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve logs" })
  }
})

// GET /admin/api/stats - Retrieve stats
router.get("/api/stats", checkAdminToken, (req, res) => {
  try {
    const data = stats.getStats()
    res.json(data)
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve stats" })
  }
})

module.exports = router
