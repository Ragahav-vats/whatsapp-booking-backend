
const db = require("../config/db");

// Get All Doctors
const getDoctors = (req, res) => {
  db.query("SELECT * FROM doctors", (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Error fetching doctors"
      });
    }

    res.status(200).json(result);
  });
};

// Add Doctor
const addDoctor = (req, res) => {
  const { name, specialization, experience, phone } = req.body;

  if (!name || !specialization) {
    return res.status(400).json({
      message: "Name and specialization are required"
    });
  }

  db.query(
    "INSERT INTO doctors (name, specialization, experience, phone) VALUES (?, ?, ?, ?)",
    [name, specialization, experience || null, phone || null],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error adding doctor"
        });
      }

      res.status(201).json({
        message: "Doctor added successfully",
        doctorId: result.insertId
      });
    }
  );
};

// Update Doctor
const updateDoctor = (req, res) => {
  const { name, specialization, experience, phone, status } = req.body;
  const { id } = req.params;

  db.query(
    `UPDATE doctors 
     SET name = ?, specialization = ?, experience = ?, phone = ?, status = ?
     WHERE id = ?`,
    [name, specialization, experience, phone, status || "active", id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error updating doctor"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Doctor not found"
        });
      }

      res.status(200).json({
        message: "Doctor updated successfully"
      });
    }
  );
};

// Delete Doctor
const deleteDoctor = (req, res) => {
  const { id } = req.params;

  db.query(
    "DELETE FROM doctors WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error deleting doctor"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Doctor not found"
        });
      }

      res.status(200).json({
        message: "Doctor deleted successfully"
      });
    }
  );
};

module.exports = {
  getDoctors,
  addDoctor,
  updateDoctor,
  deleteDoctor
};
