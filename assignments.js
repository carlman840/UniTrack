const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Middleware
function isAuthenticated(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.redirect("/login");
    }
}

// Add assignment
router.post("/add", isAuthenticated, (req, res) => {
    const userId = req.session.userId; // logged-in user
    const { course_id, title, due_date } = req.body;

    if (!course_id || !title || !due_date) {
        return res.send("All fields are required!");
    }

    const sql = `
        INSERT INTO assignments (user_id, course_id, title, due_date)
        VALUES (?, ?, ?, ?)
    `;

    db.query(sql, [userId, course_id, title, due_date], (err) => {
        if (err) return res.send("Database error: " + err.message);

        res.redirect("/dashboard");
    });
});


// ✅ Delete assignment
router.post("/delete", isAuthenticated, (req, res) => {
    const { assignment_id } = req.body;
    const sql = "DELETE FROM assignments WHERE id = ?";
    db.query(sql, [assignment_id], (err) => {
        if (err) return res.send("Database error: " + err.message);
        res.redirect("/dashboard");
    });
});

module.exports = router;
