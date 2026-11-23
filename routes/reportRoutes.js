
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getReports } = require("../controllers/reportController");

// Protect report routes
router.use(authMiddleware);

// Get all reports
router.get("/", getReports);

module.exports = router;
