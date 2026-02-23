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

/* ================================
   GET - Show Submission Form
================================ */
router.get("/add", isAuthenticated, (req, res) => {

    const userId = req.session.userId;
    const assignmentId = req.query.assignment_id;

    // If assignment_id comes from dashboard button
    if (assignmentId) {
        const sql = `
            SELECT a.id, a.title, c.course_name
            FROM assignments a
            JOIN courses c ON a.course_id = c.id
            WHERE a.id = ? AND c.user_id = ?
        `;

        db.query(sql, [assignmentId, userId], (err, results) => {
            if (err) return res.send("Database error");
            if (results.length === 0) return res.send("Invalid assignment");

            res.render("addSubmission", {
                assignments: results,
                selectedAssignment: assignmentId
            });
        });

    } else {
        // If user manually visits /submissions/add
        const sql = `
            SELECT a.id, a.title, c.course_name
            FROM assignments a
            JOIN courses c ON a.course_id = c.id
            WHERE c.user_id = ?
        `;

        db.query(sql, [userId], (err, assignments) => {
            if (err) return res.send("Database error");

            res.render("addSubmission", {
                assignments,
                selectedAssignment: null
            });
        });
    }
});


/* ================================
   POST - Save Submission
================================ */
router.post("/add", isAuthenticated, (req, res) => {

    const studentId = req.session.userId;
    const { assignment_id, marks } = req.body;

    if (!assignment_id || !marks) {
        return res.send("All fields are required!");
    }

    // Prevent duplicate submission
    const checkSql = `
        SELECT * FROM submissions
        WHERE student_id = ? AND assignment_id = ?
    `;

    db.query(checkSql, [studentId, assignment_id], (err, results) => {
        if (err) return res.send("Database error");

        if (results.length > 0) {
            return res.send("You have already submitted this assignment.");
        }

        const insertSql = `
            INSERT INTO submissions 
            (student_id, assignment_id, marks, submission_date)
            VALUES (?, ?, ?, NOW())
        `;

        db.query(insertSql, [studentId, assignment_id, marks], (err) => {
            if (err) {
                console.log(err);
                return res.send("Database error: " + err.message);
            }

            res.redirect("/dashboard");
        });
    });
});


/* ================================
   GET - View My Submissions
================================ */
router.get("/", isAuthenticated, (req, res) => {

    const sql = `
        SELECT s.id, a.title AS assignment_title, s.marks, s.submission_date
        FROM submissions s
        JOIN assignments a ON s.assignment_id = a.id
        WHERE s.student_id = ?
    `;

    db.query(sql, [req.session.userId], (err, results) => {
        if (err) return res.send("Database error");

        res.render("submissions", { data: results });
    });
});


module.exports = router;
