// frontend/src/pages/Classification.js
import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import jsPDF from 'jspdf';

/* Use r1–r12 from /public/images/retina so the bands feel full */
const RETINA_IMAGES = Array.from({ length: 12 }, (_, i) => `/images/retina/r${i + 1}.jpg`);

/* ---------- Polished marquee collage intro (same style as EarlyDetection) ---------- */
function CollageHero({ onDone, duration = 1000, title = 'RetinaCare — Full Classification', subtitle = 'Detailed DR mapping & probabilities' }) {
  const [phase, setPhase] = useState('in');

  useEffect(() => {
    const t = setTimeout(() => {
      setPhase('out');
      const t2 = setTimeout(() => onDone?.(), 900);
      return () => clearTimeout(t2);
    }, duration);
    return () => clearTimeout(t);
  }, [duration, onDone]);

  const rowImgs = (times = 2) =>
    Array.from({ length: times }).flatMap(() => RETINA_IMAGES);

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
        @keyframes marqueeL { 0% {transform:translateX(0)} 100% {transform:translateX(-50%)} }
        @keyframes marqueeR { 0% {transform:translateX(-50%)} 100% {transform:translateX(0)} }
      `}</style>

      {/* Title overlay */}
      <div style={{
        position: 'absolute', left: '50%', top: '36%',
        transform: 'translate(-50%,-50%)',
        color: '#fff', textAlign: 'center', pointerEvents: 'none'
      }}>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: 0.3 }}>{title}</h1>
        <p style={{ marginTop: 6, fontSize: 14, opacity: 0.88 }}>{subtitle}</p>
      </div>

      {/* Three alternating rows */}
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', gap: 26 }}>
        <div className="rowMask" style={{ transform: 'translateY(-120px)' }}>
          <div className="rowTrack" style={{ animation: 'marqueeL 18s linear infinite' }}>
            {rowImgs(3).map((src, i) => (
              <div key={`c1-${i}`} className="retinaCard"><img src={src} alt="" /></div>
            ))}
          </div>
        </div>
        <div className="rowMask">
          <div className="rowTrack" style={{ animation: 'marqueeR 20s linear infinite' }}>
            {rowImgs(3).map((src, i) => (
              <div key={`c2-${i}`} className="retinaCard" style={{ width: 200, height: 200 }}><img src={src} alt="" /></div>
            ))}
          </div>
        </div>
        <div className="rowMask" style={{ transform: 'translateY(120px)' }}>
          <div className="rowTrack" style={{ animation: 'marqueeL 22s linear infinite' }}>
            {rowImgs(3).map((src, i) => (
              <div key={`c3-${i}`} className="retinaCard"><img src={src} alt="" /></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Radial gauge ---------- */
function RadialGauge({ value = 0, size = 140, stroke = 14 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  const dash = (pct / 100) * c;
  const remain = c - dash;
  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id="g1" x1="0" x2="1">
            <stop offset="0" stopColor="#d8b4fe" />
            <stop offset="1" stopColor="#2dd4bf" />
          </linearGradient>
        </defs>
        <g transform={`translate(${size / 2},${size / 2})`}>
          <circle r={r} stroke="#eef3f6" strokeWidth={stroke} fill="none" />
          <circle
            r={r}
            stroke="url(#g1)"
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${dash} ${remain}`}
            strokeLinecap="round"
            transform="rotate(-90)"
          />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800
        }}
      >
        {pct}%
      </div>
    </div>
  );
}

/* ---------- Probability bars ---------- */
function ProbBars({ probs }) {
  if (!probs) return null;

  const entries = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return null;

  // Top label + its target percentage
  const [topLabel, topVal] = entries[0];
  const targetPct = Math.round(topVal * 100);

  // Animate ONLY the top label
  const [animPct, setAnimPct] = useState(0);
  const rafRef = useRef();

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    setAnimPct(0);

    const duration = 700; // ms
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setAnimPct(Math.round(eased * targetPct));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [topLabel, targetPct]);

  const clampWidth = (pct) => Math.max(0, Math.min(100, pct)); // allow true 0%

  return (
    <div
      className="card"
      style={{
        padding: 18,
        borderRadius: 14,
        border: '1px solid rgba(255,255,255,0.08)',
        width: '100%',
        maxWidth: 560,
        margin: '0 auto'
      }}
    >
      <h4 style={{ margin: '0 0 10px 0' }}>Probabilities</h4>

      <div style={{ display: 'grid', gap: 8 }}>
        {entries.map(([label]) => {
          const isTop = label === topLabel;
          const shownPct = isTop ? animPct : 0; // non-top bars fixed at 0%

          return (
            <div key={label}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  color: 'var(--muted)'
                }}
              >
                <span>{label}</span>
                <span style={{ fontWeight: 800, color: '#fff' }}>
                  {shownPct}%
                </span>
              </div>

              <div
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${clampWidth(shownPct)}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      'linear-gradient(90deg,var(--accent1),var(--accent2))',
                    transition: isTop ? 'width 150ms linear' : 'none'
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}



/* ---------- Explanations ---------- */
function getStepExplanation(stepKey, topLabel) {
  const explanations = {
    preprocessed_base64: "We enhance contrast and normalize brightness to better reveal retinal features.",
    attention_base64: "Model's focus area — highlights regions most influential in classification.",
    segmentation_base64: "We segment out key retinal structures. Mucus/highlighted areas indicate possible anomalies.",
    landmarks: "Key anatomical points like the optic disc and macula are marked for reference.",
    verdict: `The model concludes that the most likely condition is "${topLabel}" based on extracted features and probability analysis.`
  };
  return explanations[stepKey] || "";
}

/* ---------- Highlight mucus on segmentation (PDF only) ---------- */
async function highlightMucus(segmentationBase64) {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = segmentationBase64;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = "rgba(255,0,0,0.3)";
      ctx.fillRect(50, 50, img.width - 100, img.height - 100);
      resolve(canvas.toDataURL("image/png"));
    };
  });
}

export default function Classification() {
  const [heroDone, setHeroDone] = useState(false);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pipelineData, setPipelineData] = useState(null);
  const [pipelineError, setPipelineError] = useState(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const intervalRef = useRef(null);

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    const p = URL.createObjectURL(f);
    setFile(f);
    setPreview(p);
    setPipelineData(null);
    setPipelineError(null);
    setStepIndex(0);
    clearInterval(intervalRef.current);
    // Auto-run pipeline after upload
    runPipeline(f, p);
  }

  async function submit(e) {
    e.preventDefault();
    if (!file) return alert('Choose an image first');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await axios.post('/api/classification', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      runPipeline(file, preview);
    } finally {
      setLoading(false);
    }
  }

  function startAnimation() {
    clearInterval(intervalRef.current);
    setStepIndex(0);
    let idx = 0;
    intervalRef.current = setInterval(() => {
      idx++;
      if (idx >= steps.length) clearInterval(intervalRef.current);
      else setStepIndex(idx);
    }, 1500);
  }

  async function runPipeline(selectedFile, selectedPreview) {
    if (!selectedFile) return;
    setPipelineLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', selectedFile);
      const r = await axios.post('/api/pipeline', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const data = r.data;
      if (selectedPreview) data.original = selectedPreview;
      setPipelineData(data);
      setTimeout(startAnimation, 400);
    } finally {
      setPipelineLoading(false);
    }
  }

  useEffect(() => () => clearInterval(intervalRef.current), []);

  const steps = [
    { label: 'Original Image', key: 'original' },
    { label: 'Preprocessed (AHE)', key: 'preprocessed_base64' },
    { label: 'Attention Map', key: 'attention_base64' },
    { label: 'Segmentation Mask', key: 'segmentation_base64' },
    { label: 'Landmarks', key: 'landmarks' },
    { label: 'Final Verdict', key: 'verdict' }
  ];

  function renderImageForStep(step) {
    if (!pipelineData) return null;
    const IMG_W = 420;
    const imgStyle = { width: `${IMG_W}px`, borderRadius: 12, display: 'block', height: 'auto' };

    if (step.key === 'original') return <img src={pipelineData.original} alt="" style={imgStyle} />;

    if (step.key === 'landmarks') {
      return (
        <div style={{ position: 'relative', width: `${IMG_W}px` }}>
          <img src={pipelineData.preprocessed_base64} alt="" style={imgStyle} />
          {Object.entries(pipelineData.landmarks || {}).map(([k, coords]) => (
            <div
              key={k}
              style={{
                position: 'absolute',
                left: `${coords[0] * 100}%`,
                top: `${coords[1] * 100}%`,
                transform: 'translate(-50%,-50%)',
                background: k === 'optic_disc' ? '#2dd4bf' : '#6366f1',
                padding: '3px 6px',
                borderRadius: 6,
                fontSize: 10,
                fontWeight: 700,
                color: '#fff',
                whiteSpace: 'nowrap'
              }}
            >
              {k.replace('_', ' ')}
            </div>
          ))}
        </div>
      );
    }

    if (step.key === 'verdict') {
      const maxProb = pipelineData?.probabilities
        ? Math.max(...Object.values(pipelineData.probabilities))
        : null;
      return (
        <div style={{
          width: `${IMG_W}px`, height: `${IMG_W}px`,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: '#2dd4bf', color: '#fff', borderRadius: 12, padding: 10, textAlign: 'center'
        }}>
          <h2 style={{ fontSize: 16, margin: 0 }}>{pipelineData.top_label}</h2>
          {maxProb != null && (
            <p style={{ fontSize: 12, margin: 0 }}>
              Confidence: {(maxProb * 100).toFixed(1)}%
            </p>
          )}
        </div>
      );
    }

    return <img src={pipelineData[step.key]} alt="" style={imgStyle} />;
  }

  const gaugeVal = pipelineData?.probabilities
    ? Math.max(...Object.values(pipelineData.probabilities))
    : null;

  /* ---------- 2-page PDF (Page 1 text, Page 2 images with captions) ---------- */
  async function downloadReport() {
    if (!pipelineData) {
      alert('Run the analysis first before downloading the report.');
      return;
    }
    const doc = new jsPDF('p', 'pt', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 40;
    const safeTop = 60;
    const safeBottom = 50;
    const now = new Date().toLocaleString();

    // Page 1 header
    doc.setFillColor(45, 212, 191);
    doc.rect(0, 0, pageWidth, 60, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(255, 255, 255);
    doc.text('RetinaCare — DR Classification Report', marginX, 38);

    let y = safeTop + 30;
    doc.setFont('helvetica', 'normal').setFontSize(12).setTextColor(0, 0, 0);
    doc.text(`Generated on: ${now}`, marginX, y); y += 18;
    doc.text(`Top Prediction: ${pipelineData.top_label}`, marginX, y); y += 16;
    if (gaugeVal != null) { doc.text(`Confidence: ${(gaugeVal * 100).toFixed(1)}%`, marginX, y); y += 14; }

    // Probabilities two columns
    const entries = Object.entries(pipelineData.probabilities || {}).sort((a, b) => b[1] - a[1]);
    const probRowH = 16;
    const probColGap = 20;
    const colW = Math.floor((pageWidth - marginX * 2 - probColGap) / 2);
    const leftColX = marginX;
    const rightColX = marginX + colW + probColGap;

    doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(33, 33, 33);
    doc.text('Probabilities', marginX, y + 2);
    doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(0, 0, 0);

    let ly = y + 26;
    let ry = y + 26;
    entries.forEach(([label, v]) => {
      const pct = `${(v * 100).toFixed(1)}%`;
      const useLeft = ly <= ry;
      const x = useLeft ? leftColX : rightColX;
      const yy = useLeft ? ly : ry;
      doc.setFillColor(248);
      doc.roundedRect(x, yy - 12, colW, probRowH, 3, 3, 'F');
      doc.text(`${label}: ${pct}`, x + 8, yy);
      if (useLeft) ly += probRowH + 4; else ry += probRowH + 4;
    });
    y = Math.max(ly, ry) + 6;

    // Explanations two columns
    doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(45, 100, 191);
    doc.text('Pipeline Step Explanations', marginX, y); y += 8;

    const gutter = 20;
    const explainColW = Math.floor((pageWidth - marginX * 2 - gutter) / 2);
    const col1X = marginX;
    const col2X = marginX + explainColW + gutter;
    let c1y = y + 18;
    let c2y = y + 18;

    function addExplanationCard({ title, body }, idx) {
      const pad = 10, badgeR = 9, lineGap = 3;
      doc.setFont('helvetica', 'bold').setFontSize(12);
      const titleH = 14;
      doc.setFont('helvetica', 'normal').setFontSize(11);
      const bodyLines = doc.splitTextToSize(body, explainColW - pad * 2 - 8);
      const bodyH = bodyLines.length * (11 + lineGap) - lineGap;
      const cardH = pad + titleH + 6 + bodyH + pad;

      const useLeft = c1y <= c2y;
      const x = useLeft ? col1X : col2X;
      const yy = useLeft ? c1y : c2y;

      const bottomLimit = pageHeight - safeBottom;
      if (yy + cardH > bottomLimit) return false;

      doc.setDrawColor(230, 235, 242);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(x, yy, explainColW, cardH, 8, 8, 'F');

      const cx = x + pad + badgeR;
      const cy = yy + pad + badgeR;
      doc.setFillColor(99, 102, 241);
      doc.circle(cx, cy, badgeR, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(255, 255, 255);
      const n = String(idx + 1);
      const tw = doc.getTextWidth(n);
      doc.text(n, cx - tw / 2, cy + 3);

      doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(33, 33, 33);
      doc.text(title, x + pad + badgeR * 2 + 6, yy + pad + 14);

      doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(60, 66, 80);
      const textY = yy + pad + 14 + 2 + 8 + 11;
      doc.text(bodyLines, x + pad, textY, { maxWidth: explainColW - pad * 2, lineHeightFactor: 1.2 });

      if (useLeft) c1y = yy + cardH + 8; else c2y = yy + cardH + 8;
      return true;
    }

    const stepsData = [
      { title: 'Preprocessed (AHE)', body: getStepExplanation('preprocessed_base64', pipelineData.top_label) },
      { title: 'Attention Map', body: getStepExplanation('attention_base64', pipelineData.top_label) },
      { title: 'Segmentation Mask', body: getStepExplanation('segmentation_base64', pipelineData.top_label) },
      { title: 'Landmarks', body: getStepExplanation('landmarks', pipelineData.top_label) },
      { title: 'Final Verdict', body: getStepExplanation('verdict', pipelineData.top_label) }
    ];
    for (let i = 0; i < stepsData.length; i++) {
      const ok = addExplanationCard(stepsData[i], i);
      if (ok === false) break;
    }

    // Page 2: images with captions
    doc.addPage();
    const gridGap = 40, topY = 60, usableW = pageWidth - marginX * 2;
    const usableH = pageHeight - topY - safeBottom;
    const cols = 2;
    const boxW = Math.floor((usableW - gridGap) / cols);
    const boxH = boxW;
    const captionH = 20;
    const rowHeight = boxH + captionH + gridGap;
    const rowsFit = Math.floor((usableH + gridGap) / rowHeight);

    let colX = marginX, rowY = topY, placed = 0;

    async function addImg(dataUrl, label, highlight = false) {
      if (!dataUrl) return true;
      if (placed >= cols * rowsFit) return false;
      const imgSrc = highlight ? await highlightMucus(dataUrl) : dataUrl;
      doc.addImage(imgSrc, 'PNG', colX, rowY, boxW, boxH, undefined, 'FAST');
      doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(33, 33, 33);
      doc.text(label, colX + boxW / 2, rowY + boxH + 14, { align: 'center' });

      placed += 1;
      if (placed % cols === 1) colX = marginX + boxW + gridGap;
      else { colX = marginX; rowY += rowHeight; }
      return true;
    }

    await addImg(pipelineData.preprocessed_base64, 'Preprocessed (AHE)');
    await addImg(pipelineData.attention_base64, 'Attention Map');
    await addImg(pipelineData.segmentation_base64, 'Segmentation Mask', true);

    doc.save('classification_report.pdf');
  }

  return (
    <>
      {!heroDone && (
        <CollageHero
          onDone={() => setHeroDone(true)}
          duration={1000}
        />
      )}

      <div
        className="container"
        style={{
          paddingBottom: 40,
          opacity: heroDone ? 1 : 0,
          transition: 'opacity 0.6s ease'
        }}
      >
        <div className="card" style={{ padding: 22, borderRadius: 16, maxWidth: 900, margin: '0 auto' }}>
          <h2>Full Classification</h2>
          <form onSubmit={submit} style={{ marginTop: 8 }}>
            <div className="upload-row" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <input type="file" accept="image/*" onChange={onFile} />
              <button className="btn" type="submit" disabled={loading}>
                {loading ? 'Analyzing…' : 'Analyze'}
              </button>
            </div>
          </form>

          {pipelineData && (
            <>
              <div style={{ position: 'relative', width: 420, margin: '14px auto' }}>
                {steps.map((step, i) => (
                  <div
                    key={i}
                    style={{
                      opacity: i === stepIndex ? 1 : 0,
                      transition: 'opacity 1s ease',
                      position: i === stepIndex ? 'relative' : 'absolute',
                      width: '100%'
                    }}
                  >
                    {renderImageForStep(step)}
                  </div>
                ))}
              </div>

              <div style={{ textAlign: 'center' }}>
                <input
                  type="range"
                  min="0"
                  max={steps.length - 1}
                  value={stepIndex}
                  onChange={(e) => setStepIndex(parseInt(e.target.value))}
                />
                <p>{steps[stepIndex].label}</p>
              </div>

              <div style={{ display: 'grid', placeItems: 'center', margin: '10px 0' }}>
                <RadialGauge value={gaugeVal ?? 0} />
              </div>
              <div style={{ textAlign: 'center', fontWeight: 800 }}>
                Top: {pipelineData.top_label}
              </div>
              <ProbBars probs={pipelineData.probabilities} />

              {/* Download after results */}
              <div style={{ marginTop: 20, textAlign: 'center' }}>
                <button className="btn secondary" type="button" onClick={downloadReport}>
                  Download Report (PDF)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
