import React, { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { getSmartRecommendation } from '../engine/smartRecommendationEngine';

const SOIL_TYPES = [
    { value: 'black', label: 'Black Soil (Kali/Regur)' },
    { value: 'red', label: 'Red Soil (Lal Mitti)' },
    { value: 'alluvial', label: 'Alluvial Soil (Jaloor)' },
    { value: 'loamy', label: 'Loamy Soil (Domat)' },
    { value: 'clay', label: 'Clay Soil (Chini Mitti)' },
    { value: 'sandy', label: 'Sandy Soil (Retili)' },
];

const WATER_SOURCES = [
    { value: 'irrigated', label: '💧 Irrigated (Tube well/Canal)' },
    { value: 'rainfed', label: '🌧️ Rainfed (Monsoon depend)' },
];

export default function SmartPlanScreen() {
    const { t } = useLanguage();
    const [step, setStep] = useState(1); // 1=Input, 2=Result
    const [form, setForm] = useState({ landSize: '', soilType: '', waterSource: '' });
    const [results, setResults] = useState([]);

    const handleNext = () => {
        if (!form.landSize || !form.soilType || !form.waterSource) return;
        const recs = getSmartRecommendation(form);
        setResults(recs);
        setStep(2);
    };

    const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

    // Helper: Format currency
    const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

    if (step === 1) {
        return (
            <div className="screen">
                <div className="screen-header">
                    <h2>🌱 Smart Planting Plan</h2>
                    <p>Get AI-based crop recommendations optimized for profit & yield.</p>
                </div>

                <div className="card">
                    <h3 className="text-lg font-bold mb-4">Tell us about your land</h3>

                    <div className="form-group mb-4">
                        <label className="form-label">Acres of Land</label>
                        <input type="number" className="form-input" placeholder="e.g. 2.5" value={form.landSize} onChange={set('landSize')} />
                    </div>

                    <div className="form-group mb-4">
                        <label className="form-label">Soil Type</label>
                        <select className="form-select" value={form.soilType} onChange={set('soilType')}>
                            <option value="">Select Soil Type</option>
                            {SOIL_TYPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                    </div>

                    <div className="form-group mb-6">
                        <label className="form-label">Water Source</label>
                        <div className="grid grid-cols-2 gap-3 mt-2">
                            {WATER_SOURCES.map(w => (
                                <button
                                    key={w.value}
                                    className={`btn ${form.waterSource === w.value ? 'btn-primary' : 'btn-secondary'}`}
                                    onClick={() => setForm(f => ({ ...f, waterSource: w.value }))}
                                >
                                    {w.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button className="btn btn-primary btn-full" onClick={handleNext} disabled={!form.landSize || !form.soilType || !form.waterSource}>
                        🚀 Generate Plan
                    </button>
                </div>

                <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200 text-sm text-green-800">
                    <p><strong>Did you know?</strong> Selecting the right crop based on soil type can increase yield by up to 30% without extra fertilizer.</p>
                </div>
            </div>
        );
    }

    // Result Screen
    const topPick = results[0];
    const others = results.slice(1, 3);

    return (
        <div className="screen">
            <div className="screen-header">
                <button className="btn-icon mr-3" onClick={() => setStep(1)}>←</button>
                <div>
                    <h2>🏆 Best Crop for You</h2>
                    <p>Based on {form.landSize} acres, {form.soilType} soil</p>
                </div>
            </div>

            {/* Top Pick Card */}
            <div className="card highlight-card mb-6" style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', border: '1px solid #10b981' }}>
                <div className="flex justify-between items-start mb-2">
                    <span className="badge badge-green text-sm">Create Highest Profit</span>
                    <span className="text-2xl">🥇</span>
                </div>
                <h3 className="text-2xl font-bold text-green-900 mb-1">{topPick.name}</h3>
                <p className="text-green-700 text-sm mb-4">{topPick.duration} duration</p>

                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 uppercase font-bold">Est. Net Profit</div>
                        <div className="text-lg font-bold text-green-700">{fmt(topPick.netProfit * form.landSize)}</div>
                        <div className="text-xs text-gray-400">for {form.landSize} acres</div>
                    </div>
                    <div className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-xs text-gray-500 uppercase font-bold">Investment</div>
                        <div className="text-lg font-bold text-red-600">{fmt(topPick.costPerAcre * form.landSize)}</div>
                        <div className="text-xs text-gray-400">seed + fertilizer</div>
                    </div>
                </div>

                <div className="space-y-2">
                    {topPick.reasons.map((r, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-green-800">
                            <span>{r}</span>
                        </div>
                    ))}
                </div>
            </div>

            <h3 className="text-lg font-bold mb-3 px-1">Other Good Options</h3>
            <div className="space-y-3">
                {others.map((crop, idx) => (
                    <div key={crop.name} className="card flex justify-between items-center">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-lg">{idx === 0 ? '🥈' : '🥉'}</span>
                                <h4 className="font-bold">{crop.name}</h4>
                            </div>
                            <p className="text-sm text-gray-500">
                                Profit: <span className="text-green-600 font-bold">{fmt(crop.netProfit * form.landSize)}</span>
                            </p>
                        </div>
                        <div className="text-right">
                            <span className={`badge ${crop.score > 50 ? 'badge-green' : 'badge-amber'}`}>
                                {crop.score}% Match
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-8 text-center">
                <button className="btn btn-secondary" onClick={() => setStep(1)}>
                    🔄 Start Over
                </button>
            </div>
        </div>
    );
}
