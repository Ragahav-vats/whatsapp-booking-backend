
const db = require("../config/db");

// Get All Services
const getServices = (req, res) => {
  db.query("SELECT * FROM services", (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Error fetching services"
      });
    }

    res.status(200).json(result);
  });
};

// Add Service
const addService = (req, res) => {
  const { name, description, price, duration } = req.body;

  if (!name || !price || !duration) {
    return res.status(400).json({
      message: "Name, price and duration are required"
    });
  }

  db.query(
    `INSERT INTO services (name, description, price, duration)
     VALUES (?, ?, ?, ?)`,
    [name, description || null, price, duration],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error adding service"
        });
      }

      res.status(201).json({
        message: "Service added successfully",
        serviceId: result.insertId
      });
    }
  );
};

// Update Service
const updateService = (req, res) => {
  const { name, description, price, duration, status } = req.body;
  const { id } = req.params;

  db.query(
    `UPDATE services
     SET name = ?, description = ?, price = ?, duration = ?, status = ?
     WHERE id = ?`,
    [name, description, price, duration, status || "active", id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error updating service"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Service not found"
        });
      }

      res.status(200).json({
        message: "Service updated successfully"
      });
    }
  );
};

// Delete Service
const deleteService = (req, res) => {
  const { id } = req.params;

  db.query(
    "DELETE FROM services WHERE id = ?",
    [id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Error deleting service"
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Service not found"
        });
      }

      res.status(200).json({
        message: "Service deleted successfully"
      });
    }
  );
};

module.exports = {
  getServices,
  addService,
  updateService,
  deleteService
};
