
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getSlots, addSlot, updateSlot, deleteSlot } = require("../controllers/slotController");

// Protect all slot routes
router.use(authMiddleware);

// Get all slots
router.get("/", getSlots);

// Add slot
router.post("/", addSlot);

// Update slot
router.put("/:id", updateSlot);

// Delete Slot
router.delete("/:id", deleteSlot);

module.exports = router;
