const express = require("express");
const db = require("../db");

const router = express.Router();

router.post("/add", (req, res) => {

  const { P_id, date, quality } = req.body;

  if (!P_id || Number(P_id) <= 0) return res.status(400).json("Product ID is required");
  if (!date) return res.status(400).json("Date is required");
  if (!quality || Number(quality) <= 0) return res.status(400).json("Quantity must be a positive number");

  db.query(
    "INSERT INTO stock_in(P_id, date, quality) VALUES (?, ?, ?)",
    [P_id, date, quality],
    (err, result) => {

      if (err) return res.status(500).json("Stock-in failed: " + err.message);

      db.query(
        "UPDATE PurchasedSpareParts SET quality = quality + ? WHERE P_id = ?",
        [quality, P_id],
        (err2) => {
          if (err2) return res.status(500).json("Stock-in recorded but quantity update failed");

          res.json("Stock In Recorded");
        }
      );
    }
  );
});

router.get("/", (req, res) => {
  db.query(
    "SELECT stock_in.*, PurchasedSpareParts.P_Name FROM stock_in JOIN PurchasedSpareParts ON stock_in.P_id = PurchasedSpareParts.P_id ORDER BY stock_in.in_ID DESC",
    (err, result) => {
      if (err) return res.status(500).json("Failed to fetch stock-in records");

      res.json(result);
    }
  );
});

// Delete stock in record
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM stock_in WHERE in_ID = ?", [id], (err, result) => {
    if (err) return res.status(500).json("Failed to delete stock in record");
    res.json("Stock in record deleted");
  });
});

// Edit stock in record
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { P_id, date, quality } = req.body;
  let updateFields = [];
  let values = [];
  if (P_id) { updateFields.push("P_id = ?"); values.push(P_id); }
  if (date) { updateFields.push("date = ?"); values.push(date); }
  if (quality) { updateFields.push("quality = ?"); values.push(quality); }
  if (updateFields.length === 0) return res.status(400).json("No fields to update");
  values.push(id);
  db.query(`UPDATE stock_in SET ${updateFields.join(", ")} WHERE in_ID = ?`, values, (err, result) => {
    if (err) return res.status(500).json("Failed to update stock in record");
    res.json("Stock in record updated");
  });
});

module.exports = router;