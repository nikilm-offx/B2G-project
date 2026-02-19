/**
 * Seed script: creates default admin user + seeds advisory rules from JSON
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, AdvisoryRule, AlertRule } = require('./models');

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI || MONGODB_URI.includes('your_mongodb')) {
    console.error('❌ Set a real MONGODB_URI in backend/.env to run seed');
    process.exit(1);
}

async function seed() {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Create admin user
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@smartcrop.app';
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@1234';
    const existing = await User.findOne({ email: adminEmail });
    if (!existing) {
        const hashed = await bcrypt.hash(adminPass, 12);
        await User.create({ name: 'Admin', email: adminEmail, password: hashed, role: 'admin' });
        console.log(`✅ Admin created: ${adminEmail} / ${adminPass}`);
    } else {
        console.log(`ℹ️  Admin already exists: ${adminEmail}`);
    }

    // Seed sample advisory rules
    const count = await AdvisoryRule.countDocuments();
    if (count === 0) {
        await AdvisoryRule.insertMany([
            { region: 'upper_godavari', crop: 'paddy', category: 'crop', season: 'kharif', title: 'Paddy Sowing Advisory', recommendation: 'Sow paddy between June 15 – July 15 after first good rain. Use certified seeds. Apply Carbofuran 3G in nursery.', isActive: true },
            { region: 'upper_godavari', crop: 'paddy', category: 'pest', season: 'kharif', title: 'Stem Borer Alert', recommendation: 'Install pheromone traps @ 5/ha. Spray Chlorantraniliprole 0.4G @ 10 kg/ha at first sign of dead heart.', pestName: 'stem_borer', isActive: true },
            { region: 'upper_godavari', crop: 'paddy', category: 'fertilizer', season: 'kharif', title: 'Paddy Fertilizer Schedule', recommendation: 'Basal: DAP 87 kg + MOP 67 kg. Top-dress 1: Urea 87 kg at 30 DAT. Top-dress 2: Urea 87 kg at 60 DAT.', isActive: true },
            { region: 'vidarbha', crop: 'cotton', category: 'crop', season: 'kharif', title: 'Cotton Sowing Advisory', recommendation: 'Sow Bt cotton after first good rain in June. Treat seed with Imidacloprid 70 WS @ 7g/kg. Spacing: 90×60 cm.', isActive: true },
            { region: 'vidarbha', crop: 'cotton', category: 'pest', season: 'kharif', title: 'Bollworm Management', recommendation: 'Install pheromone traps @ 5/ha. Spray Emamectin Benzoate 5 SG @ 0.4 g/L at first sign of bollworm damage.', pestName: 'bollworm', isActive: true },
            { region: 'malwa_plateau', crop: 'soybean', category: 'crop', season: 'kharif', title: 'Soybean Sowing Advisory', recommendation: 'Treat seed with Rhizobium + PSB culture @ 5g/kg. Sow June 15 – July 15. Spacing: 45×5 cm.', isActive: true },
        ]);
        console.log('✅ Seeded 6 advisory rules');
    } else {
        console.log(`ℹ️  Advisory rules already exist (${count} records)`);
    }

    // Seed sample alerts
    const alertCount = await AlertRule.countDocuments();
    if (alertCount === 0) {
        await AlertRule.insertMany([
            { region: 'all', type: 'weather', severity: 'high', title: 'Heavy Rain Alert', message: 'Heavy rainfall expected in next 48 hours. Delay pesticide application. Ensure field drainage.', isActive: true },
            { region: 'all', type: 'pest', severity: 'medium', title: 'Fall Armyworm Warning', message: 'Fall armyworm reported in maize fields. Install pheromone traps. Spray Emamectin Benzoate if infestation exceeds 5% plants.', isActive: true },
            { region: 'all', type: 'market', severity: 'low', title: 'MSP Procurement Open', message: 'FCI procurement centers open for paddy at MSP ₹2,183/q. Carry land records and Aadhaar for registration.', isActive: true },
        ]);
        console.log('✅ Seeded 3 alert rules');
    }

    await mongoose.disconnect();
    console.log('✅ Seed complete!');
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1); });
