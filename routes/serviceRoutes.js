
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getServices, addService, updateService, deleteService } = require("../controllers/serviceControllers");

// Protect all service routes
router.use(authMiddleware);

// Get all services
router.get("/", getServices);

// Add service
router.post("/", addService);

// Update service
router.put("/:id", updateService);

// Delete service
router.delete("/:id", deleteService);

module.exports = router;

