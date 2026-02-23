const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const prisma = new PrismaClient();

// Get Analytics Summary (Admin & Collector)
router.get('/summary', authenticateToken, authorizeRoles('Admin', 'Collector'), async (req, res) => {
    try {
        const totalCount = await prisma.application.count();
        const approvedCount = await prisma.application.count({ where: { status: 'APPROVED' } });
        const rejectedCount = await prisma.application.count({ where: { status: 'REJECTED' } });

        const pendingByStatus = await prisma.application.groupBy({
            by: ['status'],
            _count: {
                _all: true,
            },
            where: {
                NOT: {
                    status: { in: ['APPROVED', 'REJECTED'] }
                }
            }
        });

        res.json({
            totalCount,
            approvedCount,
            rejectedCount,
            pendingByStatus,
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching analytics', error: error.message });
    }
});

module.exports = router;
