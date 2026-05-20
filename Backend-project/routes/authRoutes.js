const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();

router.post("/register", async (req, res) => {
  const { Username, Password } = req.body;

  if (!Username || !Username.trim()) return res.status(400).json("Username is required");
  if (!Password || Password.length < 4) return res.status(400).json("Password must be at least 4 characters");

  const trimmedUsername = Username.trim();
  const hashedPassword = await bcrypt.hash(Password, 10);

  console.log(`Registering user: ${trimmedUsername}, hashed password: ${hashedPassword.substring(0, 20)}...`);

  db.query(
    "INSERT INTO users (Username, Password) VALUES (?, ?)",
    [trimmedUsername, hashedPassword],
    (err, result) => {
      if (err) {
        console.error("DB insert error:", err.code, err.message);
        if (err.code === "ER_DUP_ENTRY") {
          return res.json("Username already exists");
        }
        return res.status(500).json("Failed to register: " + err.message);
      }

      console.log(`User registered with ID: ${result.insertId}`);
      res.json("User Registered");
    }
  );
});

router.post("/login", async (req, res) => {
  const { Username, Password } = req.body;

  if (!Username || !Username.trim()) return res.status(400).json("Username is required");
  if (!Password) return res.status(400).json("Password is required");

  db.query(
    "SELECT * FROM users WHERE Username=?",
    [Username.trim()],
    async (err, result) => {
      if (err) {
        console.error("DB error:", err);
        return res.status(500).json("Database error");
      }

      if (!result || result.length === 0) {
        console.log(`User not found: ${Username}`);
        return res.json("User not found");
      }

      const user = result[0];
      console.log(`Login attempt for user: ${user.Username}, stored password hash: ${user.Password.substring(0, 20)}...`);

      const valid = await bcrypt.compare(
        Password,
        user.Password
      );

      console.log(`Password valid: ${valid}`);

      if (!valid) {
        return res.json("Wrong password");
      }

      req.session.user = user;
      console.log("Session set, user logged in");

      res.json("Login successful");
    }
  );
});

router.get("/logout", (req, res) => {
  req.session.destroy();
  res.json("Logged out");
});

// Delete user
router.delete("/user/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM users WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json("Failed to delete user");
    res.json("User deleted");
  });
});

// Edit user (update username and/or password)
router.put("/user/:id", async (req, res) => {
  const { id } = req.params;
  const { Username, Password } = req.body;
  let updateFields = [];
  let values = [];
  if (Username) {
    updateFields.push("Username = ?");
    values.push(Username.trim());
  }
  if (Password) {
    const hashedPassword = await bcrypt.hash(Password, 10);
    updateFields.push("Password = ?");
    values.push(hashedPassword);
  }
  if (updateFields.length === 0) return res.status(400).json("No fields to update");
  values.push(id);
  db.query(`UPDATE users SET ${updateFields.join(", ")} WHERE id = ?`, values, (err, result) => {
    if (err) return res.status(500).json("Failed to update user");
    res.json("User updated");
  });
});

module.exports = router;