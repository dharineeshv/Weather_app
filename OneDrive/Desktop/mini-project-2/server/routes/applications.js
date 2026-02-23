const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Configure Multer
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ storage });

// Submit Application (Citizen)
router.post('/submit', auth(['citizen']), upload.single('document'), (req, res) => {
    const { event_name, event_date, location, description } = req.body;
    const applicationId = `APP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const documentPath = req.file ? `/uploads/${req.file.filename}` : null;

    db.run(
        `INSERT INTO applications (id, applicant_id, applicant_name, event_name, event_date, location, description, document_path) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [applicationId, req.user.id, req.user.name, event_name, event_date, location, description, documentPath],
        function (err) {
            if (err) return res.status(500).json({ message: err.message });
            res.json({ message: 'Application submitted successfully', applicationId });
        }
    );
});

// Get Applications (Role-based)
router.get('/', auth(['citizen', 'clerk', 'officer', 'collector']), (req, res) => {
    let query = 'SELECT * FROM applications';
    let params = [];

    if (req.user.role === 'citizen') {
        query += ' WHERE applicant_id = ?';
        params.push(req.user.id);
    } else {
        // Officials (Clerk, Officer, Collector) see ALL applications for history
        // but can only perform actions on those relevant to them (handled in UI)
        query += ' ORDER BY created_at DESC';
    }

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ message: err.message });
        res.json(rows);
    });
});

// Update Application Status (Workflow)
router.patch('/:id/status', auth(['clerk', 'officer', 'collector']), (req, res) => {
    const { status, remarks } = req.body;
    const applicationId = req.params.id;

    // Validate transition logic could be added here
    db.run(
        'UPDATE applications SET status = ?, remarks = ? WHERE id = ?',
        [status, remarks, applicationId],
        function (err) {
            if (err) return res.status(500).json({ message: err.message });
            res.json({ message: 'Application status updated' });
        }
    );
});

module.exports = router;
