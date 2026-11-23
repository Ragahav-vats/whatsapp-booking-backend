const db = require("../config/db");

// Get Booking Reports
const getReports = (req, res) => {

  // Booking Status Summary
  const summaryQuery = `
    SELECT
      COUNT(*) AS totalBookings,
      SUM(status = 'pending') AS pendingBookings,
      SUM(status = 'confirmed') AS confirmedBookings,
      SUM(status = 'cancelled') AS cancelledBookings
    FROM bookings
  `;

  db.query(summaryQuery, (err, summaryResult) => {

    if (err) {
      return res.status(500).json({
        message: "Error fetching report summary"
      });
    }

    // Get All Booking Details
    const detailsQuery = `
      SELECT
        bookings.id AS bookingId,
        patients.name AS patientName,
        patients.phone AS patientPhone,
        doctors.name AS doctorName,
        services.name AS serviceName,
        bookings.booking_date AS bookingDate,
        bookings.status
      FROM bookings
      JOIN patients ON bookings.patient_id = patients.id
      JOIN doctors ON bookings.doctor_id = doctors.id
      JOIN services ON bookings.service_id = services.id
      ORDER BY bookings.id DESC
    `;

    db.query(detailsQuery, (err, detailsResult) => {

      if (err) {
        return res.status(500).json({
          message: "Error fetching booking details"
        });
      }

      res.status(200).json({
        message: "Reports fetched successfully",
        summary: summaryResult[0],
        bookings: detailsResult
      });

    });

  });
};

module.exports = { getReports };