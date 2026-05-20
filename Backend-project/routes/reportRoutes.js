const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/daily", (req, res) => {

  const dateFilter = "date = CURDATE()";

  db.query(
    `SELECT 'IN' as type, stock_in.in_ID as id, stock_in.P_id, PurchasedSpareParts.P_Name, stock_in.date, stock_in.quality FROM stock_in JOIN PurchasedSpareParts ON stock_in.P_id = PurchasedSpareParts.P_id WHERE ${dateFilter} UNION ALL SELECT 'OUT' as type, stock_out.Out_id as id, stock_out.P_id, PurchasedSpareParts.P_Name, stock_out.date, stock_out.quality FROM stock_out JOIN PurchasedSpareParts ON stock_out.P_id = PurchasedSpareParts.P_id WHERE ${dateFilter} ORDER BY date DESC, id DESC`,
    (err, result) => {

      if (err) return res.status(500).json("Failed to load daily report");

      res.json(result);
    }
  );
});

router.get("/monthly", (req, res) => {

  const dateFilter = "MONTH(date)=MONTH(CURDATE()) AND YEAR(date)=YEAR(CURDATE())";

  db.query(
    `SELECT 'IN' as type, stock_in.in_ID as id, stock_in.P_id, PurchasedSpareParts.P_Name, stock_in.date, stock_in.quality FROM stock_in JOIN PurchasedSpareParts ON stock_in.P_id = PurchasedSpareParts.P_id WHERE ${dateFilter} UNION ALL SELECT 'OUT' as type, stock_out.Out_id as id, stock_out.P_id, PurchasedSpareParts.P_Name, stock_out.date, stock_out.quality FROM stock_out JOIN PurchasedSpareParts ON stock_out.P_id = PurchasedSpareParts.P_id WHERE ${dateFilter} ORDER BY date DESC, id DESC`,
    (err, result) => {

      if (err) return res.status(500).json("Failed to load monthly report");

      res.json(result);
    }
  );
});

router.get("/summary", (req, res) => {
  db.query(
    `SELECT PurchasedSpareParts.P_id, PurchasedSpareParts.P_Name, PurchasedSpareParts.quality as remaining, COALESCE(si.total_in, 0) as total_in, COALESCE(so.total_out, 0) as total_out FROM PurchasedSpareParts LEFT JOIN (SELECT P_id, SUM(quality) as total_in FROM stock_in GROUP BY P_id) si ON PurchasedSpareParts.P_id = si.P_id LEFT JOIN (SELECT P_id, SUM(quality) as total_out FROM stock_out GROUP BY P_id) so ON PurchasedSpareParts.P_id = so.P_id ORDER BY PurchasedSpareParts.P_id`,
    (err, result) => {
      if (err) return res.status(500).json("Failed to load summary");

      res.json(result);
    }
  );
});

module.exports = router;