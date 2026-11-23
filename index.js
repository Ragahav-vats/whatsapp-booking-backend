
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const db = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const patientRoutes = require("./routes/patientRoutes");
const slotRoutes = require("./routes/slotRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const whatsappRoutes = require("./routes/whatsappRoutes");

const server = express();

// Middleware

server.use(cors());
server.use(express.json());
server.use(express.urlencoded({ extended: false }));

server.use("/api/auth", authRoutes);
server.use("/api/doctors", doctorRoutes);
server.use("/api/services", serviceRoutes);
server.use("/api/patients", patientRoutes);
server.use("/api/slots", slotRoutes);
server.use("/api/bookings", bookingRoutes);
server.use("/api/dashboard", dashboardRoutes);
server.use("/api/reports", reportRoutes);
server.use("/api/whatsapp", whatsappRoutes);

// Test API
server.get("/", (req, res) => {
  res.send("<h1>WhatsApp Booking System Backend is Running!</h1>");
});

// Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
