
require("dotenv").config();

const db = require("./config/db");
const bcrypt = require("bcrypt");

// Admin details
const name = "Admin";
const email = "admin@gmail.com";
const password = "Admin@12345";

// Create Admin
async function createAdmin() {
  try {
    // Password hash
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save admin in database
   db.query(
  "UPDATE users SET name = ?, password = ? WHERE email = ?",
  [name, hashedPassword, email],
  (err, result) => {
    if (err) {
      console.log("Admin update failed:", err.message);
    } else {
      console.log("Admin password updated successfully!");
    }

    db.end();
  }
);

  } catch (error) {
    console.log("Error:", error.message);
    db.end();
  }
}

createAdmin();
