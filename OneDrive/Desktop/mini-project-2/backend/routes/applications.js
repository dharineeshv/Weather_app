const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const prisma = new PrismaClient();

// Submit Application (Citizen)
router.post('/submit', authenticateToken, authorizeRoles('Citizen'), async (req, res) => {
    try {
        const { eventName, eventType, eventDate, eventTime, location, crowdSize, documents } = req.body;

        const application = await prisma.application.create({
            data: {
                citizenId: req.user.id,
                eventName,
                eventType,
                eventDate: new Date(eventDate),
                eventTime,
                location,
                crowdSize: parseInt(crowdSize),
                status: 'SUBMITTED',
                documents: {
                    create: documents || [],
                },
            },
        });

        // Create initial history
        await prisma.approvalHistory.create({
            data: {
                applicationId: application.id,
                officerId: req.user.id, // Citizen is the "initiator"
                status: 'SUBMITTED',
                remarks: 'Application submitted by citizen.',
            },
        });

        res.status(201).json(application);
    } catch (error) {
        res.status(500).json({ message: 'Error submitting application', error: error.message });
    }
});

// Get Applications (Role-based)
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userRole = req.user.role;
        let query = {};

        if (userRole === 'Citizen') {
            query = { citizenId: req.user.id };
        } else if (userRole === 'Clerk') {
            query = { status: 'SUBMITTED' };
        } else if (userRole === 'Police') {
            query = { status: 'UNDER_CLERK_REVIEW' };
        } else if (userRole === 'Revenue') {
            query = { status: 'UNDER_POLICE_REVIEW' };
        } else if (userRole === 'Collector') {
            query = { status: 'UNDER_REVENUE_REVIEW' };
        } else if (userRole === 'Admin') {
            query = {}; // Admin sees all
        }

        const applications = await prisma.application.findMany({
            where: query,
            include: { citizen: { select: { name: true, email: true } }, history: true },
            orderBy: { createdAt: 'desc' },
        });

        res.json(applications);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching applications', error: error.message });
    }
});

// Review Application
router.put('/:id/review', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status, remarks } = req.body;
        const userRole = req.user.role;

        const application = await prisma.application.findUnique({ where: { id: parseInt(id) } });
        if (!application) return res.status(404).json({ message: 'Application not found' });

        let nextStatus = status;

        // Workflow Logic
        if (status === 'APPROVED') {
            if (userRole === 'Clerk') nextStatus = 'UNDER_CLERK_REVIEW'; // Actually "Forwarded by Clerk"
            if (userRole === 'Police') nextStatus = 'UNDER_POLICE_REVIEW';
            if (userRole === 'Revenue') nextStatus = 'UNDER_REVENUE_REVIEW';
            if (userRole === 'Collector') nextStatus = 'APPROVED';
        }

        const updatedApplication = await prisma.application.update({
            where: { id: parseInt(id) },
            data: {
                status: nextStatus,
                updatedAt: new Date(),
            },
        });

        await prisma.approvalHistory.create({
            data: {
                applicationId: parseInt(id),
                officerId: req.user.id,
                status: nextStatus,
                remarks: remarks || '',
            },
        });

        // If Approved by Collector, generate dummy certificate URL
        if (nextStatus === 'APPROVED' && userRole === 'Collector') {
            await prisma.certificate.create({
                data: {
                    applicationId: parseInt(id),
                    certificateUrl: `/certificates/CERT-${id}.pdf`,
                    signedBy: req.user.id.toString(),
                },
            });
        }

        res.json(updatedApplication);
    } catch (error) {
        res.status(500).json({ message: 'Error reviewing application', error: error.message });
    }
});

// Application Details
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const application = await prisma.application.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                citizen: { select: { name: true, email: true, mobile: true } },
                history: { include: { officer: { select: { name: true, role: true } } } },
                documents: true,
                certificate: true,
            },
        });
        res.json(application);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching details', error: error.message });
    }
});

module.exports = router;
