const express = require("express");
const router = express.Router();
const pool = require("../db/db");

router.get("/", async (req, res) => {
  try {

    const result = await pool.query(
      "SELECT * FROM categories ORDER BY parent_id NULLS FIRST, id"
    );

    res.json(result.rows);

  } catch (e) {

    console.error(e);
    res.status(500).json({ error: "Ошибка сервера" });

  }
});

module.exports = router;