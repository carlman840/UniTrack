require("dotenv").config();

const express = require("express");
const session = require("express-session");
const path = require("path");

const authRoutes = require("./routes/auth");
const db = require("./config/db");
const courseRoutes = require("./routes/courses");
const assignmentRoutes = require("./routes/assignments");
const submissionRoutes = require("./routes/submissions");
const transcriptRoutes = require("./routes/transcript");

const app = express();

// ----------------- MIDDLEWARE -----------------

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ✅ SESSION MUST COME BEFORE ROUTES
app.use(
  session({
    secret: "unitrack_secret_key",
    resave: false,
    saveUninitialized: false
  })
);

// ----------------- VIEW ENGINE -----------------

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// static files
app.use(express.static("public"));

// ----------------- ROUTES -----------------

app.use("/", authRoutes);
app.use("/courses", courseRoutes);
app.use("/assignments", assignmentRoutes);
app.use("/submissions", submissionRoutes);
app.use("/transcript", transcriptRoutes); // ✅ moved AFTER session

// ----------------- TEST ROUTE -----------------

// Root route
app.get("/", (req, res) => {
    if (req.session.userId) {
        // User is logged in, go to dashboard
        res.redirect("/dashboard");
    } else {
        // Not logged in, show login page
        res.redirect("/login");
    }
});

// ----------------- SUBMISSIONS PAGE -----------------

app.get('/submissions', (req, res) => {

    const sql = `
        SELECT 
            students.name AS student_name,
            assignments.title AS assignment_title,
            submissions.marks,
            submissions.submission_date
        FROM submissions
        JOIN students ON submissions.student_id = students.id
        JOIN assignments ON submissions.assignment_id = assignments.id
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.log(err);
            return res.send("Database error");
        }

        res.render('submissions', { data: results });
    });

});

// ----------------- START SERVER -----------------

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://127.0.0.1:${PORT}`);
});