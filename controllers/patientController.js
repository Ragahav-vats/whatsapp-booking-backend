
const db = require("../config/db");

// Get All Patients
const getPatients = (req, res) => {
  db.query("SELECT * FROM patients", (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Error fetching patients"
      });
    }

    res.status(200).json(result);
  });
};

// Add Patient
const addPatient = (req, res) => {
  const { name, phone, email, age, gender } = req.body;

  if (!name || !phone) {
    return res.status(400).json({
      message: "Name and phone are required"
    });
  }

  db.query(
    `INSERT INTO patients (name, phone, email, age, gender)
     VALUES (?, ?, ?, ?, ?)`,
    [
      name,
      phone,
      email || null,
      age || null,
      gender || null
    ],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "Patient phone already exists"
          });
        }

        return res.status(500).json({
          message: "Error adding patient"
        });
      }

      res.status(201).json({
        message: "Patient added successfully",
        patientId: result.insertId
      });
    }
  );
};

// Update Patient
const updatePatient = (req, res) => {
  const { name, phone, email, age, gender } = req.body;
  const { id } = req.params;

  db.query(
    `UPDATE patients
     SET name = ?, phone = ?, email = ?, age = ?, gender = ?
     WHERE id = ?`,
    [name, phone, email || null, age || null, gender || null, id],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "Patient phone already exists"
          });
        }

        return res.status(500).json({
          message: "Error updating patient"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Patient not found"
        });
      }

      res.status(200).json({
        message: "Patient updated successfully"
      });
    }
  );
};

// Delete Patient
const deletePatient = (req, res) => {
  const { id } = req.params;

  db.query(
    "DELETE FROM patients WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error deleting patient"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Patient not found"
        });
      }

      res.status(200).json({
        message: "Patient deleted successfully"
      });
    }
  );
};

module.exports = {
  getPatients,
  addPatient,
  updatePatient,
  deletePatient
};
