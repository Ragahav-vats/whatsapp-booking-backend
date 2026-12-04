const bcrypt = require("bcrypt");
const db = require("./config/db");

const newPassword = "Admin@123456";

bcrypt.hash(newPassword, 10, (err, hashedPassword) => {
  if (err) {
    console.log("Password Hash Error:", err);
    process.exit(1);
  }

  db.query(
    "UPDATE users SET password = ? WHERE email = ?",
    [hashedPassword, "admin@gmail.com"],
    (error, result) => {
      if (error) {
        console.log("Database Error:", error);
      } else if (result.affectedRows === 0) {
        console.log("Admin account not found!");
      } else {
        console.log("Admin password updated successfully!");
      }

      db.end();
    }
  );
});