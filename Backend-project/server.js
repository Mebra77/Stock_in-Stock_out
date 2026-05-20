const express = require("express");
const cors = require("cors");
const session = require("express-session");
const authRoutes = require("./routes/authRoutes");
const sparePartsRoutes = require("./routes/sparePartsRoutes");
const stockInRoutes = require("./routes/stockInRoutes");
const stockOutRoutes = require("./routes/stockOutRoutes");
const reportRoutes = require("./routes/reportRoutes");
const db = require("./db");

const app = express();

app.use(cors({ 
  origin: ["http://localhost:3000", "http://localhost:3001"], 
  credentials: true 
}));
app.use(express.json());
app.use(session({ 
  secret: "garage-secret", 
  resave: false, 
  saveUninitialized: false,
  cookie: { 
    secure: false, // set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  } 
}));

// Initialize database tables on startup
db.query(`
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(255) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL
  )
`, (err) => {
  if (err) console.error("Failed to create users table:", err);
});

db.query(`
  CREATE TABLE IF NOT EXISTS PurchasedSpareParts (
    P_id INT AUTO_INCREMENT PRIMARY KEY,
    P_Name VARCHAR(255) NOT NULL,
    quality INT NOT NULL DEFAULT 0,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL
  )
`, (err) => {
  if (err) console.error("Failed to create PurchasedSpareParts table:", err);
});

db.query(`
  CREATE TABLE IF NOT EXISTS stock_in (
    in_ID INT AUTO_INCREMENT PRIMARY KEY,
    P_id INT NOT NULL,
    date DATETIME NOT NULL,
    quality INT NOT NULL,
    FOREIGN KEY (P_id) REFERENCES PurchasedSpareParts(P_id) ON DELETE CASCADE
  )
`, (err) => {
  if (err) console.error("Failed to create stock_in table:", err);
});

db.query(`
  CREATE TABLE IF NOT EXISTS stock_out (
    Out_id INT AUTO_INCREMENT PRIMARY KEY,
    P_id INT NOT NULL,
    date DATETIME NOT NULL,
    quality INT NOT NULL,
    FOREIGN KEY (P_id) REFERENCES PurchasedSpareParts(P_id) ON DELETE CASCADE
  )
`, (err) => {
  if (err) console.error("Failed to create stock_out table:", err);
});

console.log("Database tables initialized");

app.use("/api/auth", authRoutes);
app.use("/api/spareparts", sparePartsRoutes);
app.use("/api/stockin", stockInRoutes);
app.use("/api/stockout", stockOutRoutes);
app.use("/api/report", reportRoutes);

app.get("/", (req, res) => {
  res.send("Backend Server Running Successfully");
});

app.get("/test-db", (req, res) => {
  db.query("SELECT 1", (err) => {
    if (err) {
      console.log(err);
      res.send("Database Failed");
    } else {
      res.send("Database Connected Successfully");
    }
  });
});


app.post("/add-sparepart", (req, res) => {
  const { P_Name, quality, unit_price, total_price } = req.body;

  const sql =
    "INSERT INTO PurchasedSpareParts (P_Name, quality, unit_price, total_price) VALUES (?, ?, ?, ?)";

  db.query(sql, [P_Name, quality, unit_price, total_price], (err) => {
    if (err) {
      console.log(err);
      res.send("Failed to add spare part");
    } else {
      res.send("Spare Part Added Successfully");
    }
  });
});

// READ
app.get("/spareparts", (req, res) => {
  db.query("SELECT * FROM PurchasedSpareParts", (err, result) => {
    if (err) {
      console.log(err);
      res.send("Failed to fetch data");
    } else {
      res.json(result);
    }
  });
});

app.put("/update-sparepart/:id", (req, res) => {
  const id = req.params.id;
  const { P_Name, quality, unit_price, total_price } = req.body;

  const sql =
    "UPDATE PurchasedSpareParts SET P_Name=?, quality=?, unit_price=?, total_price=? WHERE P_id=?";

  db.query(sql, [P_Name, quality, unit_price, total_price, id], (err) => {
    if (err) {
      console.log(err);
      res.send("Update failed");
    } else {
      res.send("Updated successfully");
    }
  });
});

// DELETE
app.delete("/delete-sparepart/:id", (req, res) => {
  const id = req.params.id;
  console.log("Delete request received for ID:", id);

  db.query("DELETE FROM PurchasedSpareParts WHERE P_id=?", [id], (err, result) => {
    if (err) {
      console.log("Delete error:", err);
      res.send("Delete failed");
    } else {
      console.log("Delete result:", result);
      if (result.affectedRows === 0) {
        console.log("No rows deleted - ID not found");
        res.send("No part found with that ID");
      } else {
        res.send("Deleted successfully");
      }
    }
  });
});

app.post("/stock-in", (req, res) => {
  const { P_id, date, quality } = req.body;

  const sql = "INSERT INTO stock_in (P_id, date, quality) VALUES (?, ?, ?)";

  db.query(sql, [P_id, date, quality], (err) => {
    if (err) {
      console.log(err);
      res.send(" Stock-in failed");
    } else {
      res.send(" Stock-in recorded");
    }
  });
});


app.post("/stock-out", (req, res) => {
  const { P_id, date, quality } = req.body;

  const sql = "INSERT INTO stock_out (P_id, date, quality) VALUES (?, ?, ?)";

  db.query(sql, [P_id, date, quality], (err) => {
    if (err) {
      console.log(err);
      res.send(" Stock-out failed");
    } else {
      res.send(" Stock-out recorded");
    }
  });
});

app.get("/daily-report", (req, res) => {
  const sql = "SELECT * FROM stock_in WHERE DATE(date)=CURDATE()";

  db.query(sql, (err, result) => {
    if (err) {
      console.log(err);
      res.send("Daily report failed");
    } else {
      res.json(result);
    }
  });
});

app.get("/monthly-report", (req, res) => {
  const sql =
    "SELECT * FROM stock_in WHERE MONTH(date)=MONTH(CURDATE()) AND YEAR(date)=YEAR(CURDATE())";

  db.query(sql, (err, result) => {
    if (err) {
      console.log(err);
      res.send("Monthly report failed");
    } else {
      res.json(result);
    }
  });
});

app.listen(5000, () => {
  console.log(" Server running on port 5000");
});