import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

export default function Pipeline() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const [stepIndex, setStepIndex] = useState(0);
  const intervalRef = useRef(null);

  const steps = [
    { label: 'Original Image', key: 'original' },
    { label: 'Preprocessed (AHE)', key: 'preprocessed_base64' },
    { label: 'Attention Map', key: 'attention_base64' },
    { label: 'Segmentation Mask', key: 'segmentation_base64' },
    { label: 'Landmarks', key: 'landmarks' },
    { label: 'Final Verdict', key: 'verdict' }
  ];

  function mockResponse() {
  return {
    original: "/mock/original.jpg",
    preprocessed_base64: "/mock/preprocessed.jpg",
    attention_base64: "/mock/attention.jpg",
    segmentation_base64: "/mock/segmentation.jpg",
    landmarks: { optic_disc: [0.72, 0.38], fovea: [0.43, 0.52] },
    probabilities: {
      "No DR signs": 0.12, "Mild (NPDR)": 0.34, "Moderate NPDR": 0.28,
      "Severe NPDR": 0.12, "Very Severe NPDR": 0.06, "PDR": 0.05, "Advanced PDR": 0.03
    },
    top_label: "Mild (NPDR)"
  };
}

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setData(null);
    setStepIndex(0);
  }

  async function runPipeline(e) {
    e.preventDefault();
    if (!file) return alert("Choose an image first");
    setLoading(true);

    try {
      const fd = new FormData();
      fd.append('image', file);

      let res;
      try {
        const r = await axios.post('/api/pipeline', fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        res = r.data;
      } catch {
        res = mockResponse(preview);
      }

      res.original = preview; // store original in data
      setData(res);
      setLoading(false);

      // start animation after 0.5s
      setTimeout(() => {
        let idx = 0;
        intervalRef.current = setInterval(() => {
          idx++;
          if (idx >= steps.length) {
            clearInterval(intervalRef.current);
          } else {
            setStepIndex(idx);
          }
        }, 1500);
      }, 500);
    } catch (err) {
      console.error(err);
      setLoading(false);
      alert("Processing failed");
    }
  }

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  function renderImageForStep(step) {
    if (!data) return null;
    if (step.key === 'original') return <img src={data.original} alt="" />;
    if (step.key === 'landmarks') {
      return (
        <div style={{ position: 'relative' }}>
          <img src={data.preprocessed_base64} alt="" />
          {Object.entries(data.landmarks || {}).map(([k, coords]) => (
            <div key={k} style={{
              position: 'absolute',
              left: `${coords[0] * 100}%`,
              top: `${coords[1] * 100}%`,
              transform: 'translate(-50%, -50%)',
              background: k === 'optic_disc' ? '#2dd4bf' : '#6366f1',
              padding: '4px 6px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: 'bold',
              color: '#fff'
            }}>{k.replace('_', ' ')}</div>
          ))}
        </div>
      );
    }
    if (step.key === 'verdict') {
      return (
        <div style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#2dd4bf',
          color: '#fff',
          borderRadius: '10px',
          padding: '20px'
        }}>
          <h2>{data.top_label}</h2>
          <p>Confidence: {(Math.max(...Object.values(data.probabilities)) * 100).toFixed(1)}%</p>
        </div>
      );
    }
    return <img src={data[step.key]} alt="" />;
  }

  return (
    <div className="container" style={{ padding: '20px' }}>
      <h2>Model Pipeline (Animated)</h2>
      <input type="file" accept="image/*" onChange={onFile} />
      <button onClick={runPipeline} disabled={loading} style={{ marginLeft: '10px' }}>
        {loading ? 'Processing...' : 'Run Pipeline'}
      </button>

      <div style={{ position: 'relative', width: '100%', maxWidth: '500px', margin: '20px auto' }}>
        {steps.map((step, i) => (
          <div key={i} style={{
            opacity: i === stepIndex ? 1 : 0,
            transition: 'opacity 1s ease',
            position: i === stepIndex ? 'relative' : 'absolute',
            width: '100%',
            height: 'auto'
          }}>
            {renderImageForStep(step)}
          </div>
        ))}
      </div>

      {data && (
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
      )}
    </div>
  );
}
