// frontend/src/pages/EarlyDetection.js
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';
import { useNavigate } from 'react-router-dom';

/* Use all r1–r12 so the bands feel full */
const RETINA_IMAGES = Array.from({ length: 12 }, (_, i) => `/images/retina/r${i + 1}.jpg`);

/* ---------- Polished, professional marquee collage (no overlap) ---------- */
function CollageHero({ onDone, duration = 2500 }) {
  const [phase, setPhase] = useState('in');

  useEffect(() => {
    const t = setTimeout(() => {
      setPhase('out');
      const t2 = setTimeout(() => onDone?.(), 900);
      return () => clearTimeout(t2);
    }, duration);
    return () => clearTimeout(t);
  }, [duration, onDone]);

  // duplicate images in each row so the marquee looks continuous
  const rowImgs = (times = 2) =>
    Array.from({ length: times })
      .flatMap(() => RETINA_IMAGES);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'radial-gradient(1200px 700px at 50% 40%, #0f172a 0%, #0b1323 60%, #070e1a 100%)',
        overflow: 'hidden',
        transition: 'opacity 0.9s ease',
        opacity: phase === 'out' ? 0 : 1
      }}
    >
      <style>{`
        .rowTrack {
          display: inline-flex;
          align-items: center;
          gap: 18px;
          padding: 0 18px;
          will-change: transform;
        }
        .rowMask {
          position: relative;
          width: 140%;
          left: -20%;
          overflow: hidden;
          mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
        }
        .retinaCard {
          width: 180px;
          height: 180px;
          border-radius: 16px;
          overflow: hidden;
          flex: 0 0 auto;
          box-shadow: 0 10px 24px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.05);
          background: rgba(255,255,255,0.02);
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .retinaCard:hover {
          transform: translateY(-3px) scale(1.03);
          box-shadow: 0 14px 30px rgba(0,0,0,0.45), 0 0 0 2px rgba(45,212,191,0.35) inset;
          border-color: rgba(45,212,191,0.55);
        }
        .retinaCard img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          filter: saturate(1.05) contrast(1.05);
        }
        /* gentle alternating marquee */
        @keyframes marqueeL {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes marqueeR {
          0%   { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
      `}</style>

      {/* Title overlay */}
      <div style={{
        position: 'absolute', left: '50%', top: '36%',
        transform: 'translate(-50%,-50%)',
        color: '#fff', textAlign: 'center', pointerEvents: 'none'
      }}>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: 0.3 }}>
          RetinaCare — Early Detection
        </h1>
        <p style={{ marginTop: 6, fontSize: 14, opacity: 0.88 }}>
          Quick DR screening to detect early signs
        </p>
      </div>

      {/* Three neat bands, alternating directions */}
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', gap: 26 }}>
        {/* Row 1 (left) */}
        <div className="rowMask" style={{ transform: 'translateY(-120px)' }}>
          <div
            className="rowTrack"
            style={{ animation: 'marqueeL 18s linear infinite' }}
          >
            {rowImgs(3).map((src, i) => (
              <div key={`r1-${i}`} className="retinaCard">
                <img src={src} alt="" />
              </div>
            ))}
          </div>
        </div>

        {/* Row 2 (right) */}
        <div className="rowMask">
          <div
            className="rowTrack"
            style={{ animation: 'marqueeR 20s linear infinite' }}
          >
            {rowImgs(3).map((src, i) => (
              <div key={`r2-${i}`} className="retinaCard" style={{ width: 200, height: 200 }}>
                <img src={src} alt="" />
              </div>
            ))}
          </div>
        </div>

        {/* Row 3 (left) */}
        <div className="rowMask" style={{ transform: 'translateY(120px)' }}>
          <div
            className="rowTrack"
            style={{ animation: 'marqueeL 22s linear infinite' }}
          >
            {rowImgs(3).map((src, i) => (
              <div key={`r3-${i}`} className="retinaCard">
                <img src={src} alt="" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Lesion bar ---------- */
function LesionGrowthBar({ stage }) {
  const labels = ['No DR', 'Early', 'Moderate', 'Severe', 'PDR'];
  const maxStage = 6;
  const pct = (stage / maxStage) * 100;
  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ height: 12, background: '#eee', borderRadius: 6, position: 'relative' }}>
        <div
          style={{
            width: `${pct}%`,
            background: stage <= 1 ? '#22c55e' : stage <= 3 ? '#facc15' : '#ef4444',
            height: '100%',
            borderRadius: 6
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 4 }}>
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Page ---------- */
export default function EarlyDetection() {
  const navigate = useNavigate();
  const [heroDone, setHeroDone] = useState(false);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pipelineData, setPipelineData] = useState(null);
  const [stageCode, setStageCode] = useState(null);

  const stageLabels = [
    'No DR signs',
    'Early Stage',
    'Moderate NPDR',
    'Severe NPDR',
    'Very Severe NPDR',
    'PDR',
    'Advanced PDR'
  ];
  const stageToCode = (label) =>
    stageLabels.findIndex((l) => l.toLowerCase() === String(label).toLowerCase());

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    const p = URL.createObjectURL(f);
    setFile(f);
    setPreview(p);
    setPipelineData(null);
    setStageCode(null);
  }

  async function submit() {
    if (!file) return alert('Choose an image first');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const r = await axios.post('/api/pipeline', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setPipelineData({ original: preview, ...r.data });
      setStageCode(stageToCode(r.data.top_label));
    } finally {
      setLoading(false);
    }
  }

  function downloadReport() {
    if (!pipelineData) return;
    const doc = new jsPDF();
    doc.setFontSize(18).text('Early Detection Report', 20, 20);
    doc.setFontSize(12).text(`Date: ${new Date().toLocaleString()}`, 20, 40);
    doc.text(`Prediction: ${pipelineData.top_label}`, 20, 60);
    if (stageCode <= 1) {
      doc.text('Your retina appears healthy or in very early stages.', 20, 80);
    } else {
      doc.text('Signs of DR beyond the early stage detected.', 20, 80);
      doc.text('Please proceed to Full Classification.', 20, 100);
    }
    doc.save('early_detection_report.pdf');
  }

  return (
    <>
      {!heroDone && <CollageHero onDone={() => setHeroDone(true)} duration={1000} />}

      <div
        className="container"
        style={{
          paddingBottom: 40,
          opacity: heroDone ? 1 : 0,
          transition: 'opacity 0.6s ease'
        }}
      >
        <div className="card" style={{ padding: 20 }}>
          <h2>Early Detection</h2>
          <p style={{ color: 'var(--muted)' }}>Quick DR screening to detect early signs.</p>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 12 }}>
            <input type="file" accept="image/*" onChange={onFile} />
            <button className="btn" onClick={submit} disabled={!file || loading}>
              {loading ? 'Analyzing…' : 'Analyze'}
            </button>
            {pipelineData && (
              <button className="btn secondary" onClick={downloadReport}>
                Download Report
              </button>
            )}
          </div>

          {pipelineData && (
            <div style={{ marginTop: 20, textAlign: 'center' }}>
              <img src={pipelineData.original} alt="Original" style={{ width: 200, borderRadius: 8 }} />
              <h3>{pipelineData.top_label}</h3>
              <LesionGrowthBar stage={stageCode} />
              {stageCode > 1 && (
                <p style={{ color: '#ef4444', fontWeight: 600 }}>
                  Possible lesion growth detected. Please proceed to{' '}
                  <span
                    style={{ textDecoration: 'underline', cursor: 'pointer' }}
                    onClick={() => navigate('/classification')}
                  >
                    Full Classification
                  </span>
                  .
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
