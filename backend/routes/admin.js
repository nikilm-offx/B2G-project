const express = require('express');
const { User, AdvisoryRule, AlertRule } = require('../models');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// All admin routes require auth + admin role
router.use(authMiddleware, adminMiddleware);

// GET /admin/farmers — list all farmers with search/filter
router.get('/farmers', async (req, res) => {
    try {
        const { search, region, page = 1, limit = 20 } = req.query;
        const query = { role: 'user' };
        if (region) query.region = region;
        if (search) query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
        ];
        const total = await User.countDocuments(query);
        const farmers = await User.find(query)
            .select('-password')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit));
        res.json({ farmers, total, page: Number(page), pages: Math.ceil(total / limit) });
    } catch {
        res.status(500).json({ error: 'Failed to fetch farmers' });
    }
});

// GET /admin/farmers/:id — get single farmer
router.get('/farmers/:id', async (req, res) => {
    try {
        const farmer = await User.findById(req.params.id).select('-password');
        if (!farmer) return res.status(404).json({ error: 'Farmer not found' });
        res.json({ farmer });
    } catch {
        res.status(500).json({ error: 'Failed to fetch farmer' });
    }
});

// PUT /admin/farmers/:id — enable/disable farmer
router.put('/farmers/:id', async (req, res) => {
    try {
        const { isActive } = req.body;
        const farmer = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true }).select('-password');
        res.json({ farmer });
    } catch {
        res.status(500).json({ error: 'Failed to update farmer' });
    }
});

// GET /admin/advisories — list all advisory rules
router.get('/advisories', async (req, res) => {
    try {
        const { region, crop, category } = req.query;
        const query = {};
        if (region) query.region = region;
        if (crop) query.crop = crop;
        if (category) query.category = category;
        const advisories = await AdvisoryRule.find(query).sort({ region: 1, crop: 1, category: 1 });
        res.json({ advisories });
    } catch {
        res.status(500).json({ error: 'Failed to fetch advisories' });
    }
});

// POST /admin/advisories — create new advisory rule
router.post('/advisories', async (req, res) => {
    try {
        const rule = await AdvisoryRule.create({ ...req.body, updatedBy: req.user.id });
        res.status(201).json({ rule });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /admin/advisories/:id — edit advisory rule
router.put('/advisories/:id', async (req, res) => {
    try {
        const rule = await AdvisoryRule.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedBy: req.user.id, updatedAt: new Date() },
            { new: true }
        );
        if (!rule) return res.status(404).json({ error: 'Advisory not found' });
        res.json({ rule });
    } catch {
        res.status(500).json({ error: 'Failed to update advisory' });
    }
});

// DELETE /admin/advisories/:id
router.delete('/advisories/:id', async (req, res) => {
    try {
        await AdvisoryRule.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Failed to delete advisory' });
    }
});

// GET /admin/alerts
router.get('/alerts', async (req, res) => {
    try {
        const alerts = await AlertRule.find().sort({ createdAt: -1 });
        res.json({ alerts });
    } catch {
        res.status(500).json({ error: 'Failed to fetch alerts' });
    }
});

// POST /admin/alerts
router.post('/alerts', async (req, res) => {
    try {
        const alert = await AlertRule.create(req.body);
        res.status(201).json({ alert });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PUT /admin/alerts/:id
router.put('/alerts/:id', async (req, res) => {
    try {
        const alert = await AlertRule.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!alert) return res.status(404).json({ error: 'Alert not found' });
        res.json({ alert });
    } catch {
        res.status(500).json({ error: 'Failed to update alert' });
    }
});

// DELETE /admin/alerts/:id
router.delete('/alerts/:id', async (req, res) => {
    try {
        await AlertRule.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch {
        res.status(500).json({ error: 'Failed to delete alert' });
    }
});

// GET /admin/stats — dashboard overview
router.get('/stats', async (req, res) => {
    try {
        const [totalFarmers, totalAdvisories, totalAlerts] = await Promise.all([
            User.countDocuments({ role: 'user' }),
            AdvisoryRule.countDocuments(),
            AlertRule.countDocuments({ isActive: true }),
        ]);
        res.json({ totalFarmers, totalAdvisories, totalAlerts });
    } catch {
        res.status(500).json({ error: 'Failed to get stats' });
    }
});

module.exports = router;
