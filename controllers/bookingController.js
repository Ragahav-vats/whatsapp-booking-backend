
const db = require("../config/db");

// Get All Bookings
const getBookings = (req, res) => {
  const query = `
    SELECT 
      bookings.*,
      patients.name AS patient_name,
      patients.phone AS patient_phone,
      doctors.name AS doctor_name,
      services.name AS service_name,
      time_slots.start_time,
      time_slots.end_time
    FROM bookings
    JOIN patients ON bookings.patient_id = patients.id
    JOIN doctors ON bookings.doctor_id = doctors.id
    JOIN services ON bookings.service_id = services.id
    JOIN time_slots ON bookings.slot_id = time_slots.id
    ORDER BY bookings.id DESC
  `;

  db.query(query, (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Error fetching bookings"
      });
    }

    res.status(200).json(result);
  });
};

// Create Booking
const createBooking = (req, res) => {
  const {
    patient_id,
    doctor_id,
    service_id,
    slot_id,
    booking_date
  } = req.body;

  if (!patient_id || !doctor_id || !service_id || !slot_id || !booking_date) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  // Check slot availability
  db.query(
    "SELECT * FROM time_slots WHERE id = ? AND doctor_id = ?",
    [slot_id, doctor_id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Database error"
        });
      }

      if (result.length === 0) {
        return res.status(404).json({
          message: "Slot not found for this doctor"
        });
      }

      if (result[0].status !== "available") {
        return res.status(400).json({
          message: "This slot is already booked"
        });
      }

      // Mark slot as booked only if still available
      db.query(
        "UPDATE time_slots SET status = 'booked' WHERE id = ? AND status = 'available'",
        [slot_id],
        (err, updateResult) => {
          if (err) {
            return res.status(500).json({
              message: "Error updating slot"
            });
          }

          if (updateResult.affectedRows === 0) {
            return res.status(400).json({
              message: "This slot is already booked"
            });
          }

          // Save booking
          db.query(
            `INSERT INTO bookings
             (patient_id, doctor_id, service_id, slot_id, booking_date)
             VALUES (?, ?, ?, ?, ?)`,
            [patient_id, doctor_id, service_id, slot_id, booking_date],
            (err, insertResult) => {
              if (err) {
                // Make slot available again if booking fails
                db.query(
                  "UPDATE time_slots SET status = 'available' WHERE id = ?",
                  [slot_id]
                );

                return res.status(500).json({
                  message: "Error creating booking"
                });
              }

              res.status(201).json({
                message: "Booking created successfully",
                bookingId: insertResult.insertId
              });
            }
          );
        }
      );
    }
  );
};

// Update Booking Status
const updateBooking = (req, res) => {
  const { status } = req.body;
  const { id } = req.params;

  if (!["pending", "confirmed", "cancelled"].includes(status)) {
    return res.status(400).json({
      message: "Invalid booking status"
    });
  }

  db.query(
    "UPDATE bookings SET status = ? WHERE id = ?",
    [status, id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error updating booking"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Booking not found"
        });
      }

      // Release slot when booking is cancelled
      if (status === "cancelled") {
        db.query(
          `UPDATE time_slots
           SET status = 'available'
           WHERE id = (SELECT slot_id FROM bookings WHERE id = ?)`,
          [id],
          () => {}
        );
      }

      res.status(200).json({
        message: "Booking status updated successfully"
      });
    }
  );
};

// Delete Booking
const deleteBooking = (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT slot_id FROM bookings WHERE id = ?
  `;

  db.query(query, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ message: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const slotId = result[0].slot_id;

    db.query(
      "DELETE FROM bookings WHERE id = ?",
      [id],
      (deleteErr) => {
        if (deleteErr) {
          return res.status(500).json({ message: deleteErr.message });
        }

        db.query(
          "UPDATE time_slots SET status = 'available' WHERE id = ?",
          [slotId],
          (slotErr) => {
            if (slotErr) {
              return res.status(500).json({ message: slotErr.message });
            }

            return res.status(200).json({
              message: "Booking deleted successfully",
            });
          }
        );
      }
    );
  });
};

module.exports = {
  getBookings,
  createBooking,
  updateBooking,
  deleteBooking
};
