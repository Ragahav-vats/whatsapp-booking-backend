
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getPatients, addPatient, updatePatient, deletePatient } = require("../controllers/patientController");

// Protect all patient routes
router.use(authMiddleware);

// Get all patients
router.get("/", getPatients);

// Add patient
router.post("/", addPatient);

// Update patient
router.put("/:id", updatePatient);

// Delete patient
router.delete("/:id", deletePatient);

module.exports = router;
