const express = require("express");
const router = express.Router();
const db = require("../config/db");
const PDFDocument = require("pdfkit");

// Download transcript
router.get("/download", (req, res) => {

    if (!req.session.userId) {
        return res.redirect("/login");
    }

    const userId = req.session.userId;

    const sql = `
        SELECT course_name, credit_hours, grade
        FROM courses
        WHERE user_id = ?
    `;

    db.query(sql, [userId], (err, courses) => {
        if (err) {
            console.log(err);
            return res.send("Database error");
        }

        // Create PDF
        const doc = new PDFDocument();

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=transcript.pdf");

        doc.pipe(res);

        // Title
        doc.fontSize(20).text("UniTrack Transcript", { align: "center" });
        doc.moveDown();

        // Table Header
        doc.fontSize(12).text("Course | Credit Hours | Grade");
        doc.moveDown();

        // Data
        courses.forEach(c => {
            doc.text(`${c.course_name} | ${c.credit_hours} | ${c.grade || "N/A"}`);
        });

        doc.end();
    });
});

module.exports = router;