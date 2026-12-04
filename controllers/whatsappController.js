const db = require("../config/db");

const twilio = require("twilio");

// Temporary session storage for demo
const sessions = new Map();

// XML special characters escape
const escapeXML = (text) => {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
};

const sendReply = (res, message) => {
  const twiml = new twilio.twiml.MessagingResponse();

  const callbackUrl = `${process.env.PUBLIC_URL}/api/whatsapp/status`;

  twiml.message(
    {
      action: callbackUrl,
      statusCallback: callbackUrl,
      method: "POST"
    },
    message
  );

  res.type("text/xml");
  res.send(twiml.toString());
};


// const sendReply = (res, message) => {
//   const twiml = new twilio.twiml.MessagingResponse();

//   twiml.message(message);

//   console.log("WhatsApp Reply:", message);

//   return res
//     .status(200)
//     .type("text/xml")
//     .send(twiml.toString());
// };


const handleWhatsAppMessage = (req, res) => {
  const message = (req.body.Body || "").trim();
  const sender = req.body.From;

  console.log("WhatsApp Message:", message);
  console.log("Sender:", sender);

  console.log("Full Twilio Request:", req.body);

  // Get or create patient session
  let session = sessions.get(sender) || {};

  // Welcome Message
  if (["hi", "hii", "hello"].includes(message.toLowerCase())) {
    sessions.set(sender, { step: "main_menu" });

    return sendReply(
      res,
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
          return sendReply(res, "Sorry! Unable to fetch services. Please try again.");
        }

        if (services.length === 0) {
          return sendReply(res, "Currently no services are available.");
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

        return sendReply(res, reply);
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
        res,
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
          return sendReply(res, "Sorry! Unable to fetch doctors. Please try again.");
        }

        if (doctors.length === 0) {
          return sendReply(res, "Currently no doctors are available.");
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

        return sendReply(res, reply);
      }
    );

    return;
  }

  // Doctor Selected
  if (session.step === "awaiting_doctor") {
    const selectedIndex = Number(message) - 1;
    const selectedDoctor = session.doctors[selectedIndex];

    if (!Number.isInteger(selectedIndex) || !selectedDoctor) {
      return sendReply(
        res,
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
          return sendReply(res, "Sorry! Unable to fetch available slots.");
        }

        if (slots.length === 0) {
          return sendReply(
            res,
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

        return sendReply(res, reply);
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
        res,
        "Invalid slot number. Please select a valid number from the available slots."
      );
    }

        session.selectedSlot = selectedSlot;
          session.step = "awaiting_patient_name";
          sessions.set(sender, session);

          return sendReply(
            res,
            "👤 Please enter your full name:"
          );
        }

    // Ask Patient Name
  if (session.step === "slot_selected") {
    session.step = "awaiting_patient_name";
    sessions.set(sender, session);

    return sendReply(
      res,
      "👤 Please enter your full name:"
    );
  }

  // Receive Patient Name
  if (session.step === "awaiting_patient_name") {
    const patientName = message.trim();

    if (patientName.length < 3) {
      return sendReply(
        res,
        "Please enter a valid full name."
      );
    }

    session.patientName = patientName;
    session.step = "confirm_booking";
    sessions.set(sender, session);

    const date = new Date(
      session.selectedSlot.slot_date
    ).toLocaleDateString("en-IN");

    return sendReply(
      res,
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
      res,
      "Please reply YES to confirm your appointment."
    );
  }

  const patientPhone = sender.replace("whatsapp:", "");

  // Check if patient already exists
  // Check patient using both phone and name
      db.query(
        "SELECT id FROM patients WHERE phone = ? AND name = ?",
        [patientPhone, session.patientName],
          (err, patients) => {

      if (err) {
        console.log("Patient Error:", err);
        return sendReply(res, "Unable to process your booking.");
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
        return sendReply(res, "Unable to reserve this slot. Please try again.");
      }

      // Slot already booked or unavailable
      if (slotResult.affectedRows === 0) {
        sessions.delete(sender);
        return sendReply(
          res,
          "Sorry! This slot is no longer available. Please send Hi and book another slot."
        );
      }

      // Step 2: Create booking after successfully reserving slot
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
                  res,
                  "Sorry! Unable to create your booking. Please try again."
                );
              }
            );

            return;
          }

          // Step 3: Booking successful
          sessions.delete(sender);

          return sendReply(
            res,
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
            return sendReply(res, "Unable to save patient details.");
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
    res,
    "Invalid option!\n\nReply 1 to Book an Appointment."
  );
};

const handleWhatsAppStatus = (req, res) => {
  console.log("========== WHATSAPP DELIVERY STATUS ==========");
  console.log("Message SID:", req.body.MessageSid);
  console.log("Message Status:", req.body.MessageStatus);
  console.log("Error Code:", req.body.ErrorCode || "No Error");
  console.log("Channel Error:", req.body.ChannelStatusMessage || "No Error");
  console.log("==============================================");

  res.type("text/xml").send("<Response/>");
};

module.exports = {
  handleWhatsAppMessage,
  handleWhatsAppStatus
};

