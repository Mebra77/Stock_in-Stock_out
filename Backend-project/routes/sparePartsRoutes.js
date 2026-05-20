const express = require("express");
const db = require("../db");

const router = express.Router();

router.post("/add", (req, res) => {
  const { P_Name, quality, unit_price, total_price } = req.body;

  if (!P_Name || !P_Name.trim()) return res.status(400).json("Part name is required");
  if (!quality || Number(quality) <= 0) return res.status(400).json("Quantity must be a positive number");
  if (!unit_price || Number(unit_price) <= 0) return res.status(400).json("Unit price must be a positive number");
  if (!total_price || Number(total_price) <= 0) return res.status(400).json("Total price must be a positive number");

  db.query(
    "INSERT INTO PurchasedSpareParts(P_Name, quality, unit_price, total_price) VALUES (?, ?, ?, ?)",
    [P_Name, quality, unit_price, total_price],
    (err, result) => {
      if (err) return res.status(500).json("Failed to add part: " + err.message);

      res.json("Spare Part Added");
    }
  );
});

router.get("/", (req, res) => {
  db.query(
    "SELECT * FROM PurchasedSpareParts",
    (err, result) => {
      if (err) return res.status(500).json("Failed to fetch parts");

      res.json(result);
    }
  );
});

// Delete spare part
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM PurchasedSpareParts WHERE P_id = ?", [id], (err, result) => {
    if (err) return res.status(500).json("Failed to delete spare part");
    res.json("Spare part deleted");
  });
});

// Edit spare part
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { P_Name, quality, unit_price, total_price } = req.body;
  let updateFields = [];
  let values = [];
  if (P_Name) { updateFields.push("P_Name = ?"); values.push(P_Name); }
  if (quality) { updateFields.push("quality = ?"); values.push(quality); }
  if (unit_price) { updateFields.push("unit_price = ?"); values.push(unit_price); }
  if (total_price) { updateFields.push("total_price = ?"); values.push(total_price); }
  if (updateFields.length === 0) return res.status(400).json("No fields to update");
  values.push(id);
  db.query(`UPDATE PurchasedSpareParts SET ${updateFields.join(", ")} WHERE P_id = ?`, values, (err, result) => {
    if (err) return res.status(500).json("Failed to update spare part");
    res.json("Spare part updated");
  });
});

module.exports = router;