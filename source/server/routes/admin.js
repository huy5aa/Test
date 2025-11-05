const express = require("express");
const router = express.Router();
const {
    LOG_PATH
} = require("../utils/logger");

// API đơn giản để xem log hiện tại (dùng cho debug/dashboard)
router.get("/logs", (req, res) => {
    try {
        const logs = require(LOG_PATH);
        res.json({
            ok: true,
            data: logs
        });
    } catch (e) {
        res.status(500).json({
            ok: false,
            error: e.message
        });
    }
});

module.exports = router;