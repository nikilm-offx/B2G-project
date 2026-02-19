require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const { authMiddleware } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── File Upload ─────────────────────────────────────────────────────────────
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ── MongoDB ─────────────────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || '';
let dbConnected = false;

if (MONGODB_URI && !MONGODB_URI.includes('your_mongodb')) {
    mongoose.connect(MONGODB_URI)
        .then(() => { dbConnected = true; console.log('✅ MongoDB connected'); })
        .catch((err) => console.error('❌ MongoDB error:', err.message));
} else {
    console.log('⚠️  Running without MongoDB (in-memory mode). Set MONGODB_URI in .env');
}

// ── Auth & Admin Routes ─────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

// ── Farmer Data Routes (require auth) ──────────────────────────────────────
const { Log, SoilHealth, Advisory } = (() => {
    const mongoose = require('mongoose');
    const LogSchema = new mongoose.Schema({
        farmerId: String,
        date: { type: Date, default: Date.now },
        crop: String,
        ureaKg: Number,
        notes: String,
        imageUrl: String,
        synced: { type: Boolean, default: false },
    });
    const SoilHealthSchema = new mongoose.Schema({
        farmerId: String,
        date: { type: Date, default: Date.now },
        residueBurned: Boolean,
        manureKg: Number,
        compostKg: Number,
        ph: Number,
        healthScore: Number,
        synced: { type: Boolean, default: false },
    });
    const AdvisorySchema = new mongoose.Schema({
        farmerId: String,
        region: String,
        crop: String,
        category: String,
        advice: String,
        date: { type: Date, default: Date.now },
    });
    return {
        Log: mongoose.models.Log || mongoose.model('Log', LogSchema),
        SoilHealth: mongoose.models.SoilHealth || mongoose.model('SoilHealth', SoilHealthSchema),
        Advisory: mongoose.models.Advisory || mongoose.model('Advisory', AdvisorySchema),
    };
})();

// Logs
app.get('/api/logs', authMiddleware, async (req, res) => {
    try {
        const logs = await Log.find({ farmerId: req.user.id }).sort({ date: -1 });
        res.json(logs);
    } catch { res.status(500).json({ error: 'Failed to fetch logs' }); }
});

app.post('/api/logs', authMiddleware, async (req, res) => {
    try {
        const log = await Log.create({ ...req.body, farmerId: req.user.id });
        res.status(201).json(log);
    } catch { res.status(500).json({ error: 'Failed to create log' }); }
});

// Soil Health
app.get('/api/soil-health', authMiddleware, async (req, res) => {
    try {
        const records = await SoilHealth.find({ farmerId: req.user.id }).sort({ date: -1 });
        res.json(records);
    } catch { res.status(500).json({ error: 'Failed to fetch soil health' }); }
});

app.post('/api/soil-health', authMiddleware, async (req, res) => {
    try {
        const record = await SoilHealth.create({ ...req.body, farmerId: req.user.id });
        res.status(201).json(record);
    } catch { res.status(500).json({ error: 'Failed to create soil health record' }); }
});

// Image upload
app.post('/api/images', authMiddleware, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

app.use('/uploads', express.static(uploadDir));

// Batch sync
app.post('/api/sync', authMiddleware, async (req, res) => {
    try {
        const { logs = [], soilHealth = [] } = req.body;
        const farmerId = req.user.id;
        const logResults = await Promise.all(logs.map(l => Log.create({ ...l, farmerId, synced: true })));
        const soilResults = await Promise.all(soilHealth.map(s => SoilHealth.create({ ...s, farmerId, synced: true })));
        res.json({ synced: { logs: logResults.length, soilHealth: soilResults.length } });
    } catch { res.status(500).json({ error: 'Sync failed' }); }
});

// Public: get active advisories from DB (fallback to JSON engine)
app.get('/api/advisories/public', async (req, res) => {
    try {
        const { region, crop, category } = req.query;
        const query = { isActive: true, isPrivate: false };
        if (region) query.region = region;
        if (crop) query.crop = crop;
        if (category) query.category = category;
        const { AdvisoryRule } = require('./models');
        const rules = await AdvisoryRule.find(query);
        res.json({ rules });
    } catch { res.status(500).json({ error: 'Failed to fetch advisories' }); }
});

// ── Planning / Crop Recommendation Sessions ─────────────────────────────
const PlanningSession = (() => {
    const PlanningSchema = new mongoose.Schema({
        farmerId: String,
        date: { type: Date, default: Date.now },
        landSize: Number,
        soilType: String,
        ph: Number,
        organicMatter: String,
        waterSource: String,
        season: String,
        rainfall: Number,
        tempMin: Number,
        tempMax: Number,
        region: String,
        imdNote: String,
        soilImageUrl: String,
        topCrop: String,  // name of crop ranked #1
    });
    return mongoose.models.PlanningSession || mongoose.model('PlanningSession', PlanningSchema);
})();

app.post('/api/planning/analyze', authMiddleware, async (req, res) => {
    try {
        const {
            landSize, soilType, ph, organicMatter, waterSource,
            season, rainfall, tempMin, tempMax, region, imdNote, soilImageUrl,
            topCrop,
        } = req.body;

        const session = await PlanningSession.create({
            farmerId: req.user.id,
            landSize: parseFloat(landSize) || 0,
            soilType, ph: ph ? parseFloat(ph) : undefined,
            organicMatter, waterSource, season,
            rainfall: rainfall ? parseFloat(rainfall) : undefined,
            tempMin: tempMin ? parseFloat(tempMin) : undefined,
            tempMax: tempMax ? parseFloat(tempMax) : undefined,
            region, imdNote, soilImageUrl, topCrop,
        });

        res.status(201).json({ success: true, sessionId: session._id, date: session.date });
    } catch (err) {
        console.error('Planning session error:', err.message);
        res.status(500).json({ error: 'Failed to save planning session' });
    }
});

app.get('/api/planning/history', authMiddleware, async (req, res) => {
    try {
        const sessions = await PlanningSession.find({ farmerId: req.user.id })
            .sort({ date: -1 }).limit(20);
        res.json(sessions);
    } catch {
        res.status(500).json({ error: 'Failed to fetch planning history' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', db: dbConnected ? 'connected' : 'disconnected', time: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 Smart Crop Advisor API running on port ${PORT}`);
    console.log(`   Auth: POST /api/auth/register, POST /api/auth/login`);
    console.log(`   Admin: GET /api/admin/farmers, /api/admin/advisories`);
});
