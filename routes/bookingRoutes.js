
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getBookings, createBooking, updateBooking, deleteBooking } = require("../controllers/bookingController");

// Protect all booking routes
router.use(authMiddleware);

// Get all bookings
router.get("/", getBookings);

// Create booking
router.post("/", createBooking);

// Update booking status
router.put("/:id", updateBooking);

router.delete("/:id", deleteBooking);

module.exports = router;
