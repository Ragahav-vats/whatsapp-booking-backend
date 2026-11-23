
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
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword],
      (err, result) => {
        if (err) {
          console.log("Admin creation failed:", err.message);
        } else {
          console.log("Admin created successfully!");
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
