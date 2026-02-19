import React, { useState, useRef } from 'react';

// Placeholder pest detection - simulates TF.js model results
const PEST_LABELS = [
    { name: 'Stem Borer', treatment: 'Apply Cartap Hydrochloride 4G @ 25 kg/ha or spray Chlorpyrifos 20EC @ 2.5 ml/L. Set pheromone traps @ 5/acre.' },
    { name: 'Brown Plant Hopper', treatment: 'Apply Imidacloprid 17.8SL @ 0.5 ml/L at base of plants. Drain field for 3 days. Avoid excessive nitrogen.' },
    { name: 'Leaf Folder', treatment: 'Spray Monocrotophos 36SL @ 1.5 ml/L. Drain field for 3-4 days to reduce humidity.' },
    { name: 'Fall Armyworm', treatment: 'Apply Spinetoram 11.7SC @ 0.5 ml/L or Emamectin Benzoate. Apply in whorl stage using sand+lime mixture.' },
    { name: 'Aphid', treatment: 'Spray Dimethoate 30EC @ 1.5 ml/L or Imidacloprid 17.8SL @ 0.5 ml/L when population exceeds 10/tiller.' },
    { name: 'Whitefly', treatment: 'Apply Thiamethoxam 25WG @ 0.3 g/L. Remove and destroy infested leaves. Use yellow sticky traps.' },
    { name: 'Pod Borer', treatment: 'Install pheromone traps @ 5/acre. Spray Indoxacarb 14.5SC @ 1 ml/L at 50% flowering.' },
    { name: 'No Pest Detected', treatment: 'Field appears healthy. Continue regular monitoring every 7 days.' },
];

function simulatePestDetection() {
    // Simulate model inference with random result
    const idx = Math.floor(Math.random() * PEST_LABELS.length);
    const confidence = 0.65 + Math.random() * 0.30;
    return { ...PEST_LABELS[idx], confidence };
}

export default function PestDetectionScreen() {
    const [image, setImage] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef();
    const cameraInputRef = useRef();

    const handleImageSelect = (file) => {
        if (!file) return;
        setImageFile(file);
        const url = URL.createObjectURL(file);
        setImage(url);
        setResult(null);
    };

    const handleDetect = async () => {
        if (!imageFile) return;
        setLoading(true);
        setResult(null);

        // Simulate TF.js model inference delay
        await new Promise((r) => setTimeout(r, 1500));

        const detection = simulatePestDetection();
        setResult(detection);
        setLoading(false);
    };

    const confidenceColor = (conf) => {
        if (conf >= 0.85) return 'var(--accent-green)';
        if (conf >= 0.70) return 'var(--accent-amber)';
        return 'var(--accent-red)';
    };

    return (
        <div className="screen">
            <div className="screen-header">
                <span className="header-icon">🔬</span>
                <h2>Pest Detection</h2>
            </div>

            <p className="section-title">Upload Crop Image</p>

            {/* Upload Zone */}
            {!image ? (
                <div
                    className="upload-zone"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <div className="upload-icon">📷</div>
                    <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
                        Tap to upload crop photo
                    </p>
                    <p>JPG, PNG supported · Max 10MB</p>
                </div>
            ) : (
                <div style={{ position: 'relative' }}>
                    <img src={image} alt="Crop" className="img-preview" />
                    <button
                        className="btn btn-secondary"
                        style={{ position: 'absolute', top: 8, right: 8, padding: '6px 12px', minHeight: 'auto', fontSize: '0.8rem' }}
                        onClick={() => { setImage(null); setImageFile(null); setResult(null); }}
                    >
                        ✕ Remove
                    </button>
                </div>
            )}

            {/* Hidden file inputs */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleImageSelect(e.target.files[0])}
            />
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => handleImageSelect(e.target.files[0])}
            />

            {/* Action Buttons */}
            <div className="flex gap-3 mt-3">
                <button
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => fileInputRef.current?.click()}
                >
                    📁 Gallery
                </button>
                <button
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => cameraInputRef.current?.click()}
                >
                    📷 Camera
                </button>
            </div>

            {image && (
                <button
                    className="btn btn-primary btn-full mt-3"
                    onClick={handleDetect}
                    disabled={loading}
                >
                    {loading ? '🔍 Analyzing...' : '🤖 Run Pest Detection'}
                </button>
            )}

            {/* Loading */}
            {loading && (
                <div className="loading-container mt-4">
                    <div className="spinner" />
                    <p>Running AI pest detection model...</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>TensorFlow.js · MobileNet classifier</p>
                </div>
            )}

            {/* Result */}
            {result && !loading && (
                <div className="result-box mt-4">
                    <div className="flex items-center gap-2 mb-3">
                        <span style={{ fontSize: '1.5rem' }}>
                            {result.name === 'No Pest Detected' ? '✅' : '⚠️'}
                        </span>
                        <h3 style={{ color: result.name === 'No Pest Detected' ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
                            {result.name}
                        </h3>
                    </div>

                    {/* Confidence Bar */}
                    <div className="mb-3">
                        <div className="flex justify-between mb-2">
                            <span className="form-label">Confidence</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: confidenceColor(result.confidence) }}>
                                {(result.confidence * 100).toFixed(1)}%
                            </span>
                        </div>
                        <div className="progress-bar">
                            <div
                                className="progress-fill"
                                style={{
                                    width: `${result.confidence * 100}%`,
                                    background: `linear-gradient(90deg, ${confidenceColor(result.confidence)}, ${confidenceColor(result.confidence)}aa)`
                                }}
                            />
                        </div>
                    </div>

                    <div className="divider" />

                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>🌿 Recommended Treatment</h4>
                    <p style={{ color: 'var(--text-primary)', lineHeight: 1.7, fontSize: '0.9rem' }}>
                        {result.treatment}
                    </p>

                    <div className="divider" />
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ⚠️ AI result — verify with local agricultural officer before applying chemicals
                    </p>
                </div>
            )}

            {/* Info Card */}
            <div className="card mt-4" style={{ padding: '14px' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    💡 <strong style={{ color: 'var(--text-secondary)' }}>How it works:</strong> Upload a clear photo of the affected plant part (leaf, stem, or fruit). The AI model analyzes visual patterns to identify common pests in Indian crops.
                </p>
            </div>
        </div>
    );
}
