
const db = require("../config/db");

// Get All Slots
const getSlots = (req, res) => {
  db.query(
    `SELECT time_slots.*, doctors.name AS doctor_name
     FROM time_slots
     JOIN doctors ON time_slots.doctor_id = doctors.id`,
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error fetching slots"
        });
      }

      res.status(200).json(result);
    }
  );
};

// Add Slot
const addSlot = (req, res) => {
  const { doctor_id, slot_date, start_time, end_time } = req.body;

  if (!doctor_id || !slot_date || !start_time || !end_time) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  if (start_time >= end_time) {
    return res.status(400).json({
      message: "End time must be after start time"
    });
  }

  db.query(
    `INSERT INTO time_slots
     (doctor_id, slot_date, start_time, end_time)
     VALUES (?, ?, ?, ?)`,
    [doctor_id, slot_date, start_time, end_time],
    (err, result) => {
      if (err) {
        if (err.code === "ER_NO_REFERENCED_ROW_2") {
          return res.status(404).json({
            message: "Doctor not found"
          });
        }

        return res.status(500).json({
          message: "Error adding slot"
        });
      }

      res.status(201).json({
        message: "Slot added successfully",
        slotId: result.insertId
      });
    }
  );
};

// Update Slot

const updateSlot = (req, res) => {
  const { doctor_id, slot_date, start_time, end_time } = req.body;
  const { id } = req.params;

  if (!doctor_id || !slot_date || !start_time || !end_time) {
    return res.status(400).json({
      message: "All fields are required"
    });
  }

  if (start_time >= end_time) {
    return res.status(400).json({
      message: "End time must be after start time"
    });
  }

  db.query(
    `UPDATE time_slots
     SET doctor_id = ?, slot_date = ?, start_time = ?, end_time = ?
     WHERE id = ?`,
    [doctor_id, slot_date, start_time, end_time, id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error updating slot"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Slot not found"
        });
      }

      res.status(200).json({
        message: "Slot updated successfully"
      });
    }
  );
};

// Delete Slot
const deleteSlot = (req, res) => {
  const { id } = req.params;

  db.query(
    "DELETE FROM time_slots WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error deleting slot"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Slot not found"
        });
      }

      res.status(200).json({
        message: "Slot deleted successfully"
      });
    }
  );
};

module.exports = {
  getSlots,
  addSlot,
  updateSlot,
  deleteSlot
};
