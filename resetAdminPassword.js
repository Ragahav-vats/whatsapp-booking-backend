
require("dotenv").config();

const mysql = require("mysql2");
const bcrypt = require("bcrypt");

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 4000,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: {
    minVersion: "TLSv1.2"
  }
});

const newPassword = "Admin@123456";

db.connect((err) => {
  if (err) {
    console.log("Database Connection Error:", err.message);
    return;
  }

  console.log("TiDB Connected Successfully!");

  bcrypt.hash(newPassword, 10, (hashErr, hashedPassword) => {
    if (hashErr) {
      console.log("Password Hash Error:", hashErr);
      return db.end();
    }

    db.query(
      "UPDATE users SET password = ? WHERE email = ?",
      [hashedPassword, "admin@gmail.com"],
      (queryErr, result) => {
        if (queryErr) {
          console.log("Password Update Error:", queryErr.message);
        } else if (result.affectedRows === 0) {
          console.log("Admin account not found!");
        } else {
          console.log("Admin Password Updated Successfully!");
        }

        db.end();
      }
    );
  });
});
