const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Middleware to check login
function isAuthenticated(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.redirect("/login");
    }
}

// Add course
router.post("/add", isAuthenticated, (req, res) => {
    const { course_name, credit_hours } = req.body;
    const userId = req.session.userId;

    if (!userId) return res.redirect("/login");

    const sql = "INSERT INTO courses (user_id, course_name, credit_hours) VALUES (?, ?, ?)";
    db.query(sql, [userId, course_name, credit_hours], (err) => {
        if (err) return res.send("Database error: " + err.message);
        res.redirect("/dashboard");
    });
});

// Update grade
router.post("/update-grade", isAuthenticated, (req, res) => {
    const { course_id, grade } = req.body;
    const sql = "UPDATE courses SET grade = ? WHERE id = ?";
    db.query(sql, [grade, course_id], (err) => {
        if (err) return res.send("Database error");
        res.redirect("/dashboard");
    });
});

// ✅ Delete course
router.post("/delete", isAuthenticated, (req, res) => {
    const { course_id } = req.body;
    const sql = "DELETE FROM courses WHERE id = ?";
    db.query(sql, [course_id], (err) => {
        if (err) return res.send("Database error: " + err.message);
        res.redirect("/dashboard");
    });
});

module.exports = router;
