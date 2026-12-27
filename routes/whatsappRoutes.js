const express = require("express");

const {
  handleWhatsAppMessage,
  handleWhatsAppStatus,
  verifyWhatsAppWebhook
} = require("../controllers/whatsappController");

const router = express.Router();

// Meta webhook verification
router.get("/", verifyWhatsAppWebhook);

// Receive incoming WhatsApp messages
router.post("/", handleWhatsAppMessage);

// WhatsApp status
router.post("/status", handleWhatsAppStatus);

module.exports = router;