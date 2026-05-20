const express = require("express");
const db = require("../db");

const router = express.Router();

router.post("/add", (req, res) => {

  const { P_id, date, quality } = req.body;

  if (!P_id || Number(P_id) <= 0) return res.status(400).json("Product ID is required");
  if (!date) return res.status(400).json("Date is required");
  if (!quality || Number(quality) <= 0) return res.status(400).json("Quantity must be a positive number");

  db.query(
    "SELECT p.P_id, COALESCE(SUM(s.quality), 0) as total_in FROM PurchasedSpareParts p LEFT JOIN stock_in s ON p.P_id = s.P_id WHERE p.P_id = ? GROUP BY p.P_id",
    [P_id],
    (errCheck, rows) => {
      if (errCheck) return res.status(500).json("Failed to check product");
      if (rows.length === 0) return res.status(400).json("Product not found");
      if (Number(quality) > Number(rows[0].total_in)) return res.status(400).json("Cannot stock out " + quality + " items. Only " + rows[0].total_in + " available from stock in.");

      db.query(
        "INSERT INTO stock_out(P_id, date, quality) VALUES (?, ?, ?)",
        [P_id, date, quality],
        (err, result) => {

          if (err) return res.status(500).json("Stock-out failed: " + err.message);

          db.query(
            "UPDATE PurchasedSpareParts SET quality = quality - ? WHERE P_id = ?",
            [quality, P_id],
            (err2) => {
              if (err2) return res.status(500).json("Stock-out recorded but spare parts update failed");

              db.query(
                "UPDATE stock_in SET quality = quality - ? WHERE P_id = ?",
                [quality, P_id],
                (err3) => {
                  if (err3) return res.status(500).json("Stock-out recorded but stock-in update failed");

                  res.json("Stock Out Recorded");
                }
              );
            }
          );
        }
      );
    }
  );
});

router.get("/", (req, res) => {
  db.query(
    "SELECT stock_out.*, PurchasedSpareParts.P_Name FROM stock_out JOIN PurchasedSpareParts ON stock_out.P_id = PurchasedSpareParts.P_id ORDER BY stock_out.Out_id DESC",
    (err, result) => {
      if (err) return res.status(500).json("Failed to fetch stock-out records");

      res.json(result);
    }
  );
});

// Delete stock out record
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM stock_out WHERE Out_id = ?", [id], (err, result) => {
    if (err) return res.status(500).json("Failed to delete stock out record");
    res.json("Stock out record deleted");
  });
});

// Edit stock out record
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
  db.query(`UPDATE stock_out SET ${updateFields.join(", ")} WHERE Out_id = ?`, values, (err, result) => {
    if (err) return res.status(500).json("Failed to update stock out record");
    res.json("Stock out record updated");
  });
});

module.exports = router;