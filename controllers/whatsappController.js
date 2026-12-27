
const db = require("../config/db");
const axios = require("axios");

// Temporary session storage
const sessions = new Map();

// Send reply through Meta WhatsApp Cloud API
const sendReply = async (sender, message) => {
  try {
    const token = process.env.META_ACCESS_TOKEN;
    const phoneNumberId = process.env.META_PHONE_NUMBER_ID;

    const url = `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`;

    const response = await axios.post(
      url,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: sender,
        type: "text",
        text: {
          body: message
        }
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("WhatsApp Reply Sent:", response.data);

  } catch (error) {
    console.log(
      "Meta WhatsApp Send Error:",
      error.response?.data || error.message
    );
  }
};


// Receive messages from Meta Webhook
const handleWhatsAppMessage = (req, res) => {
  const value = req.body?.entry?.[0]?.changes?.[0]?.value;
  const incomingMessage = value?.messages?.[0];

  // Ignore delivery status notifications
  if (!incomingMessage) {
    return res.sendStatus(200);
  }

  // This version supports text messages
  if (incomingMessage.type !== "text") {
    res.sendStatus(200);
    return sendReply(
      incomingMessage.from,
      "Please send your response as a text message."
    );
  }

  const message = (incomingMessage.text.body || "").trim();
  const sender = incomingMessage.from;

  console.log("WhatsApp Message:", message);
  console.log("Sender:", sender);

  // Acknowledge Meta immediately
  res.sendStatus(200);

  // Get or create patient session
  let session = sessions.get(sender) || {};

  // Welcome Message
  if (["hi", "hii", "hello"].includes(message.toLowerCase())) {
    sessions.set(sender, { step: "main_menu" });

    return sendReply(
      sender,
      "🏥 Welcome to Doctor Appointment Booking!\n\nReply 1 to Book an Appointment."
    );
  }

  // Open Service List
  if (message === "1" && (!session.step || session.step === "main_menu")) {
    db.query(
      "SELECT id, name, price, duration FROM services WHERE status = 'active'",
      (err, services) => {
        if (err) {
          console.log("Service Error:", err);
          return sendReply(
            sender,
            "Sorry! Unable to fetch services. Please try again."
          );
        }

        if (services.length === 0) {
          return sendReply(sender, "Currently no services are available.");
        }

        sessions.set(sender, {
          step: "awaiting_service",
          services: services
        });

        let reply = "🏥 PLEASE SELECT A SERVICE\n\n";

        services.forEach((service, index) => {
          reply += `${index + 1}. ${service.name} – ₹${Number(service.price).toLocaleString("en-IN")}\n`;
        });

        reply += "\n👉 Reply with your service number.";

        return sendReply(sender, reply);
      }
    );

    return;
  }

  // Service Selected - Show Doctors
  if (session.step === "awaiting_service") {
    const selectedIndex = Number(message) - 1;
    const selectedService = session.services[selectedIndex];

    if (!Number.isInteger(selectedIndex) || !selectedService) {
      return sendReply(
        sender,
        "Invalid service number. Please select a valid number from the service list."
      );
    }

    session.selectedService = selectedService;
    session.step = "awaiting_doctor";

    db.query(
      "SELECT id, name, specialization, experience FROM doctors WHERE status = 'active'",
      (err, doctors) => {
        if (err) {
          console.log("Doctor Error:", err);
          return sendReply(
            sender,
            "Sorry! Unable to fetch doctors. Please try again."
          );
        }

        if (doctors.length === 0) {
          return sendReply(sender, "Currently no doctors are available.");
        }

        session.doctors = doctors;
        sessions.set(sender, session);

        let reply = `✅ Selected Service: ${selectedService.name}\n\n`;
        reply += "👨‍⚕️ PLEASE SELECT A DOCTOR\n\n";

        doctors.forEach((doctor, index) => {
          reply += `${index + 1}. ${doctor.name}\n`;
          reply += `Specialization: ${doctor.specialization}\n`;

          if (doctor.experience) {
            reply += `Experience: ${doctor.experience}\n`;
          }

          reply += "\n";
        });

        reply += "👉 Reply with your doctor number.";

        return sendReply(sender, reply);
      }
    );

    return;
  }

  // Doctor Selected - Show Available Slots
  if (session.step === "awaiting_doctor") {
    const selectedIndex = Number(message) - 1;
    const selectedDoctor = session.doctors[selectedIndex];

    if (!Number.isInteger(selectedIndex) || !selectedDoctor) {
      return sendReply(
        sender,
        "Invalid doctor number. Please select a valid number from the doctor list."
      );
    }

    session.selectedDoctor = selectedDoctor;

    db.query(
      `SELECT id, slot_date, start_time, end_time
       FROM time_slots
       WHERE doctor_id = ? AND status = 'available'
       AND slot_date >= CURDATE()
       ORDER BY slot_date, start_time`,
      [selectedDoctor.id],
      (err, slots) => {
        if (err) {
          console.log("Slot Error:", err);
          return sendReply(sender, "Sorry! Unable to fetch available slots.");
        }

        if (slots.length === 0) {
          return sendReply(
            sender,
            "Sorry! No available slots for this doctor. Please select another doctor."
          );
        }

        session.slots = slots;
        session.step = "awaiting_slot";
        sessions.set(sender, session);

        let reply = `✅ Selected Doctor: ${selectedDoctor.name}\n\n`;
        reply += "📅 AVAILABLE DATE & TIME SLOTS\n\n";

        slots.forEach((slot, index) => {
          const date = new Date(slot.slot_date).toLocaleDateString("en-IN");
          const startTime = String(slot.start_time).slice(0, 5);
          const endTime = String(slot.end_time).slice(0, 5);

          reply += `${index + 1}. ${date}\n`;
          reply += `   ${startTime} - ${endTime}\n\n`;
        });

        reply += "👉 Reply with your preferred slot number.";

        return sendReply(sender, reply);
      }
    );

    return;
  }

  // Slot Selected
  if (session.step === "awaiting_slot") {
    const selectedIndex = Number(message) - 1;
    const selectedSlot = session.slots[selectedIndex];

    if (!Number.isInteger(selectedIndex) || !selectedSlot) {
      return sendReply(
        sender,
        "Invalid slot number. Please select a valid number from the available slots."
      );
    }

    session.selectedSlot = selectedSlot;
    session.step = "awaiting_patient_name";
    sessions.set(sender, session);

    return sendReply(sender, "👤 Please enter your full name:");
  }

  // Receive Patient Name
  if (session.step === "awaiting_patient_name") {
    const patientName = message.trim();

    if (patientName.length < 3) {
      return sendReply(sender, "Please enter a valid full name.");
    }

    session.patientName = patientName;
    session.step = "confirm_booking";
    sessions.set(sender, session);

    const date = new Date(
      session.selectedSlot.slot_date
    ).toLocaleDateString("en-IN");

    return sendReply(
      sender,
      `📋 APPOINTMENT DETAILS

Name: ${session.patientName}
Service: ${session.selectedService.name}
Doctor: ${session.selectedDoctor.name}
Date: ${date}
Time: ${String(session.selectedSlot.start_time).slice(0, 5)} - ${String(session.selectedSlot.end_time).slice(0, 5)}

Reply YES to confirm your booking.`
    );
  }

  // Confirm Booking
  if (session.step === "confirm_booking") {
    if (message.toLowerCase() !== "yes") {
      return sendReply(
        sender,
        "Please reply YES to confirm your appointment."
      );
    }

    // Meta sender number already contains country code
    const patientPhone = sender;

    // Check if patient already exists
    db.query(
      "SELECT id FROM patients WHERE phone = ? AND name = ?",
      [patientPhone, session.patientName],
      (err, patients) => {
        if (err) {
          console.log("Patient Error:", err);
          return sendReply(sender, "Unable to process your booking.");
        }

        const saveBooking = (patientId) => {
          const bookingDate = session.selectedSlot.slot_date;
          const slotId = session.selectedSlot.id;
          const doctorId = session.selectedDoctor.id;

          // Step 1: Atomically reserve the slot
          db.query(
            `UPDATE time_slots
             SET status = 'booked'
             WHERE id = ?
             AND doctor_id = ?
             AND status = 'available'`,
            [slotId, doctorId],
            (slotErr, slotResult) => {
              if (slotErr) {
                console.log("Slot Update Error:", slotErr);
                return sendReply(
                  sender,
                  "Unable to reserve this slot. Please try again."
                );
              }

              if (slotResult.affectedRows === 0) {
                sessions.delete(sender);

                return sendReply(
                  sender,
                  "Sorry! This slot is no longer available. Please send Hi and book another slot."
                );
              }

              // Step 2: Create booking
              db.query(
                `INSERT INTO bookings
                (patient_id, doctor_id, service_id, slot_id, booking_date, status)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                  patientId,
                  doctorId,
                  session.selectedService.id,
                  slotId,
                  bookingDate,
                  "confirmed"
                ],
                (bookingErr, result) => {
                  if (bookingErr) {
                    console.log("Booking Error:", bookingErr);

                    // Restore slot if booking creation fails
                    db.query(
                      `UPDATE time_slots
                       SET status = 'available'
                       WHERE id = ? AND status = 'booked'`,
                      [slotId],
                      (rollbackErr) => {
                        if (rollbackErr) {
                          console.log("Slot Rollback Error:", rollbackErr);
                        }

                        return sendReply(
                          sender,
                          "Sorry! Unable to create your booking. Please try again."
                        );
                      }
                    );

                    return;
                  }

                  // Step 3: Booking successful
                  sessions.delete(sender);

                  return sendReply(
                    sender,
                    `🎉 APPOINTMENT BOOKED SUCCESSFULLY!

Booking ID: ${result.insertId}
Patient: ${session.patientName}
Doctor: ${session.selectedDoctor.name}
Service: ${session.selectedService.name}

Thank you for booking with us!`
                  );
                }
              );
            }
          );
        };

        if (patients.length > 0) {
          return saveBooking(patients[0].id);
        }

        // Create new patient
        db.query(
          `INSERT INTO patients (name, phone)
           VALUES (?, ?)`,
          [session.patientName, patientPhone],
          (insertErr, patientResult) => {
            if (insertErr) {
              console.log("Patient Insert Error:", insertErr);
              return sendReply(sender, "Unable to save patient details.");
            }

            saveBooking(patientResult.insertId);
          }
        );
      }
    );

    return;
  }

  // Default Reply
  return sendReply(
    sender,
    "Invalid option!\n\nReply 1 to Book an Appointment."
  );
};


// Meta Webhook Verification
const verifyWhatsAppWebhook = (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (
    mode === "subscribe" &&
    token === process.env.META_VERIFY_TOKEN
  ) {
    console.log("Meta Webhook Verified Successfully");
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
};


// Kept temporarily for compatibility with the existing route
const handleWhatsAppStatus = (req, res) => {
  console.log("Meta Webhook Notification:", req.body);
  return res.sendStatus(200);
};


module.exports = {
  handleWhatsAppMessage,
  handleWhatsAppStatus,
  verifyWhatsAppWebhook
};
