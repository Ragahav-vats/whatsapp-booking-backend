
const express = require("express");
const { handleWhatsAppMessage, handleWhatsAppStatus } = require("../controllers/whatsappController");
const router = express.Router();


// Receive WhatsApp messages
router.post("/", handleWhatsAppMessage);
router.post("/status", handleWhatsAppStatus);

module.exports = router;
