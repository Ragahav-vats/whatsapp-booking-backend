
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getDoctors, addDoctor, updateDoctor, deleteDoctor } = require("../controllers/doctorControllers");

// All doctor routes are protected
router.use(authMiddleware);

// Get all doctors
router.get("/", getDoctors);

// Add doctor
router.post("/", addDoctor);

// Update doctor
router.put("/:id", updateDoctor);

// Delete doctor
router.delete("/:id", deleteDoctor);

module.exports = router;
