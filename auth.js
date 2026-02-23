const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const db = require("../config/db");

// Middleware
function isAuthenticated(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.redirect("/login");
    }
}

// ----------------- GET Routes -----------------

// Signup page
router.get("/signup", (req, res) => {
    res.render("signup");
});

// Login page
router.get("/login", (req, res) => {
    res.render("login");
});

// Logout
router.get("/logout", (req, res) => {
    req.session.destroy(err => {
        if (err) return res.send("Error logging out");
        res.redirect("/login");
    });
});

// Dashboard page (FIXED)
router.get("/dashboard", isAuthenticated, (req, res) => {

    const userId = req.session.userId;

    // 1️⃣ Get user info
    const userSql = "SELECT id, name, semester FROM users WHERE id = ?";
    db.query(userSql, [userId], (err, userResult) => {
        if (err) return res.send("Database error");

        const user = userResult[0];

        // 2️⃣ Get courses
        const coursesSql = "SELECT * FROM courses WHERE user_id = ?";
        db.query(coursesSql, [userId], (err, coursesResult) => {
            if (err) return res.send("Database error");

            // 3️⃣ Get assignments
            const assignmentsSql = `
                SELECT a.id, a.title, a.due_date, c.course_name,
                       CASE WHEN s.id IS NULL THEN 'Pending' ELSE 'Submitted' END AS status
                FROM assignments a
                JOIN courses c ON a.course_id = c.id
                LEFT JOIN submissions s ON a.id = s.assignment_id AND s.student_id = ?
            `;
            db.query(assignmentsSql, [userId], (err, assignmentsResult) => {
                if (err) return res.send("Database error");

                // 4️⃣ GPA calculation
                let totalCredits = 0;
                let totalPoints = 0;
                coursesResult.forEach(course => {
                    if (course.grade) {
                        const gradePoints = {
                            'A': 4,
                            'B': 3,
                            'C': 2,
                            'D': 1,
                            'F': 0
                        }[course.grade.toUpperCase()] || 0;

                        totalCredits += course.credit_hours;
                        totalPoints += gradePoints * course.credit_hours;
                    }
                });

                const gpa = totalCredits ? (totalPoints / totalCredits).toFixed(2) : "0.00";

                // 5️⃣ Render dashboard
                res.render("dashboard", {
                    user,
                    courses: coursesResult,
                    assignments: assignmentsResult,
                    gpa
                });
            });
        });
    });
});

// ----------------- POST Routes -----------------

// Signup
router.post("/signup", async (req, res) => {
    const { name, email, password, semester } = req.body;
    if (!name || !email || !password || !semester) return res.send("All fields are required!");

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const sql = "INSERT INTO users (name, email, password_hash, semester) VALUES (?, ?, ?, ?)";
        db.query(sql, [name, email, hashedPassword, semester], (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") return res.send("Email already registered!");
                return res.send("Database error: " + err.message);
            }
            res.send("Signup successful! You can now <a href='/login'>login</a>");
        });
    } catch (error) {
        res.send("Error: " + error.message);
    }
});

// Login
router.post("/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.send("All fields are required!");

    const sql = "SELECT * FROM users WHERE email = ?";
    db.query(sql, [email], async (err, results) => {
        if (err) return res.send("Database error: " + err.message);
        if (results.length === 0) return res.send("Invalid email or password!");

        const user = results[0];
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return res.send("Invalid email or password!");

        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.userSemester = user.semester;

        res.redirect("/dashboard");
    });
});

module.exports = router;
