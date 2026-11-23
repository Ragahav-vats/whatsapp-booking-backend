
const db = require("../config/db");

// Get Dashboard Statistics
const getDashboardStats = (req, res) => {

  const query = `
    SELECT
      (SELECT COUNT(*) FROM doctors) AS totalDoctors,
      (SELECT COUNT(*) FROM patients) AS totalPatients,
      (SELECT COUNT(*) FROM services) AS totalServices,
      (SELECT COUNT(*) FROM bookings) AS totalBookings,
      (SELECT COUNT(*) FROM bookings WHERE status = 'pending') AS pendingBookings,
      (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed') AS confirmedBookings,
      (SELECT COUNT(*) FROM bookings WHERE status = 'cancelled') AS cancelledBookings
  `;

  db.query(query, (err, result) => {

    if (err) {
      return res.status(500).json({
        message: "Error fetching dashboard statistics"
      });
    }

    res.status(200).json({
      message: "Dashboard data fetched successfully",
      data: result[0]
    });

  });
};

module.exports = { getDashboardStats };
