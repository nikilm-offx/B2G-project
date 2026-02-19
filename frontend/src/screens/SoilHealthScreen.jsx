import React, { useState, useEffect } from 'react';
import { saveSoilHealth, getAllSoilHealth } from '../db/indexedDB';

export default function SoilHealthScreen({ isOnline }) {
    const [residue, setResidue] = useState(false);
    const [manure, setManure] = useState('');
    const [compost, setCompost] = useState('');
    const [soilPH, setSoilPH] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState('');
    const [records, setRecords] = useState([]);

    useEffect(() => {
        loadRecords();
    }, []);

    const loadRecords = async () => {
        const all = await getAllSoilHealth();
        setRecords(all.reverse());
    };

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(''), 3000);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await saveSoilHealth({
                residueIncorporated: residue,
                manureKgPerAcre: manure ? parseFloat(manure) : null,
                compostKgPerAcre: compost ? parseFloat(compost) : null,
                soilPH: soilPH ? parseFloat(soilPH) : null,
                notes,
            });
            showToast('✅ Soil health record saved!');
            setResidue(false);
            setManure('');
            setCompost('');
            setSoilPH('');
            setNotes('');
            loadRecords();
        } catch {
            showToast('❌ Error saving record');
        }
        setSaving(false);
    };

    const getSoilHealthScore = (record) => {
        let score = 0;
        if (record.residueIncorporated) score += 30;
        if (record.manureKgPerAcre > 0) score += 35;
        if (record.compostKgPerAcre > 0) score += 35;
        return score;
    };

    return (
        <div className="screen">
            <div className="screen-header">
                <span className="header-icon">🌍</span>
                <h2>Soil Health</h2>
            </div>

            <p className="section-title">Log Soil Practices</p>

            {/* Residue Toggle */}
            <div className="card mb-3">
                <div className="toggle-row" style={{ border: 'none', padding: 0 }}>
                    <div>
                        <div className="toggle-label">Residue Incorporation</div>
                        <div className="toggle-sub">Did you incorporate crop residue this week?</div>
                    </div>
                    <label className="toggle">
                        <input type="checkbox" checked={residue} onChange={(e) => setResidue(e.target.checked)} />
                        <span className="toggle-slider" />
                    </label>
                </div>
                {residue && (
                    <div className="result-box mt-3" style={{ padding: '12px' }}>
                        <p style={{ fontSize: '0.82rem', color: 'var(--accent-green)' }}>
                            🌱 Great! Residue incorporation adds 15-20 kg N/ha equivalent and improves soil organic carbon.
                        </p>
                    </div>
                )}
            </div>

            <div className="form-group">
                <label className="form-label">Manure Applied (kg/acre)</label>
                <input
                    className="form-input"
                    type="number"
                    placeholder="e.g. 500"
                    value={manure}
                    onChange={(e) => setManure(e.target.value)}
                    min="0"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Compost Applied (kg/acre)</label>
                <input
                    className="form-input"
                    type="number"
                    placeholder="e.g. 200"
                    value={compost}
                    onChange={(e) => setCompost(e.target.value)}
                    min="0"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Soil pH (if tested)</label>
                <input
                    className="form-input"
                    type="number"
                    placeholder="e.g. 6.5"
                    value={soilPH}
                    onChange={(e) => setSoilPH(e.target.value)}
                    min="0"
                    max="14"
                    step="0.1"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Observations</label>
                <textarea
                    className="form-textarea"
                    placeholder="Soil color, texture, waterlogging issues..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                />
            </div>

            <button
                className="btn btn-primary btn-full"
                onClick={handleSave}
                disabled={saving}
            >
                {saving ? '💾 Saving...' : '💾 Save Soil Record'}
            </button>

            {/* Recent Records */}
            {records.length > 0 && (
                <>
                    <p className="section-title">Recent Records</p>
                    {records.slice(0, 3).map((rec) => {
                        const score = getSoilHealthScore(rec);
                        return (
                            <div key={rec.id} className="card mb-3">
                                <div className="flex justify-between items-center mb-2">
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                        {new Date(rec.timestamp).toLocaleDateString('en-IN')}
                                    </span>
                                    <span className={`badge ${score >= 60 ? 'badge-green' : score >= 30 ? 'badge-amber' : 'badge-red'}`}>
                                        Health Score: {score}%
                                    </span>
                                </div>
                                <div className="progress-bar mb-2">
                                    <div className="progress-fill" style={{ width: `${score}%` }} />
                                </div>
                                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                                    {rec.residueIncorporated && <span className="badge badge-green">✅ Residue</span>}
                                    {rec.manureKgPerAcre > 0 && <span className="badge badge-blue">🐄 {rec.manureKgPerAcre} kg manure</span>}
                                    {rec.compostKgPerAcre > 0 && <span className="badge badge-blue">🌿 {rec.compostKgPerAcre} kg compost</span>}
                                    {rec.soilPH && <span className="badge badge-amber">pH {rec.soilPH}</span>}
                                </div>
                            </div>
                        );
                    })}
                </>
            )}

            {toast && <div className="toast">{toast}</div>}
        </div>
    );
}
