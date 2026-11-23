
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getDashboardStats } = require("../controllers/dashboardController");

// Protect dashboard route
router.use(authMiddleware);

// Get dashboard statistics
router.get("/", getDashboardStats);

module.exports = router;
