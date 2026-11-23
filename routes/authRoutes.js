
const express = require("express");
const { login, getProfile, updateProfile, changePassword } = require("../controllers/authControllers");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

// Login API
router.post("/login", login);

// Profile APIs
router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);

// Change Password API
router.put("/change-password", authMiddleware, changePassword);


module.exports = router;
