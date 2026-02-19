const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    region: { type: String, default: '' },
    language: { type: String, default: 'en' },
    gpsCoords: { lat: Number, lon: Number },
    consent: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
    createdAt: { type: Date, default: Date.now },
});

const AdvisoryRuleSchema = new mongoose.Schema({
    region: { type: String, required: true },
    crop: { type: String, required: true },
    category: { type: String, enum: ['crop', 'pest', 'fertilizer', 'market'], required: true },
    season: { type: String, default: 'all' },
    title: { type: String, required: true },
    recommendation: { type: String, required: true },
    pestName: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    isPrivate: { type: Boolean, default: false },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
});

const AlertRuleSchema = new mongoose.Schema({
    region: { type: String, default: 'all' },
    type: { type: String, enum: ['weather', 'pest', 'market'], required: true },
    severity: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date },
    createdAt: { type: Date, default: Date.now },
});

module.exports = {
    User: mongoose.model('User', UserSchema),
    AdvisoryRule: mongoose.model('AdvisoryRule', AdvisoryRuleSchema),
    AlertRule: mongoose.model('AlertRule', AlertRuleSchema),
};
