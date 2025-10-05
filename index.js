import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

const root = createRoot(document.getElementById('root'));
root.render(<App />);

// Public assets (no import). Files must be in: frontend/public/images/retina/
const normalImg = process.env.PUBLIC_URL + '/images/retina/normal.jpg';
const mildImg = process.env.PUBLIC_URL + '/images/retina/mild.jpg';
const proliferativeImg = process.env.PUBLIC_URL + '/images/retina/proliferative.jpg';

// Optional remote fallback (used if a local image is missing)
const FALLBACK = 'https://via.placeholder.com/800x600?text=Retina+image';

class Home extends React.Component {
  state = {
    images: [
      { src: normalImg, caption: 'Normal Retina' },
      { src: mildImg, caption: 'Mild DR' },
      { src: proliferativeImg, caption: 'Proliferative DR' }
    ],
    index: 0,
    paused: false
  };

  componentDidMount() {
    this.timer = setInterval(() => {
      if (!this.state.paused) {
        this.setState(({ index, images }) => ({
          index: (index + 1) % images.length
        }));
      }
    }, 3500);
  }

  componentWillUnmount() {
    clearInterval(this.timer);
  }

  handleMouseEnter = () => this.setState({ paused: true });
  handleMouseLeave = () => this.setState({ paused: false });

  onImgError = (e) => {
    if (e.currentTarget.dataset.fallback !== '1') {
      e.currentTarget.src = FALLBACK;
      e.currentTarget.dataset.fallback = '1';
    }
  };

  render() {
    const { images, index } = this.state;

    return (
      <div className="container">
        <div className="hero" role="main">
          <div className="hero-left">
            <h1 className="hero-title">Diabetic Retinopathy Detection and Classification</h1>
            <p className="hero-sub">
              AI-assisted screening that helps identify retinal changes early — improving outcomes through timely care.
            </p>
            <div className="hero-cta">
              <Link to="/early-detection"><button className="btn">Get Started</button></Link>
              <Link to="/classification"><button className="btn secondary">Full Classification</button></Link>
            </div>
          </div>

          <div
            className="gallery"
            aria-hidden="true"
            onMouseEnter={this.handleMouseEnter}
            onMouseLeave={this.handleMouseLeave}
          >
            <div className="main-thumb" style={{ position: 'relative' }}>
              <img
                key={images[index].src}                // helps fade when src changes
                src={images[index].src}
                alt={images[index].caption}
                onError={this.onImgError}
                style={{
                  width: '100%',
                  height: 'auto',
                  borderRadius: '12px',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                  opacity: 1,
                  transition: 'opacity .6s ease'
                }}
                loading="eager"
                decoding="async"
              />
              <div className="gallery-caption">{images[index].caption}</div>
            </div>

            <div className="side-thumbs">
              {images.map((im, i) => (
                <div
                  key={im.src + i}
                  className="side-thumb"
                  onClick={() => this.setState({ index: i })}
                  style={{
                    cursor: 'pointer',
                    opacity: i === index ? 1 : 0.65,
                    border: i === index ? '2px solid var(--accent2)' : '2px solid transparent',
                    borderRadius: '8px',
                    transition: 'all .25s ease'
                  }}
                >
                  <img
                    src={im.src}
                    alt={im.caption}
                    onError={this.onImgError}
                    style={{ width: '100%', height: 'auto', borderRadius: '8px' }}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stats-strip" role="region" aria-label="Key statistics">
          <div className="stat"><div style={{ fontSize: 24 }}>95%</div><small>Accuracy</small></div>
          <div className="stat"><div style={{ fontSize: 24 }}>10,000+</div><small>Images Tested</small></div>
          <div className="stat"><div style={{ fontSize: 24 }}>50+</div><small>Clinics</small></div>
        </div>

        <div className="section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 18 }}>
            <div style={{ flex: 1 }}>
              <h3 style={{ marginTop: 0 }}>Why RetinaCare?</h3>
              <p style={{ color: 'var(--muted)' }}>
                Accurate, fast screening for diabetic retinopathy using a validated AI model — designed to help clinicians triage and patients get timely care.
              </p>
              <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                <div className="card">
                  <div className="icon-wrap"><ChipIcon /></div>
                  <h4>AI-Powered Analysis</h4>
                  <p style={{ color: 'var(--muted)' }}>Advanced models trained on large datasets for robust detection.</p>
                </div>
                <div className="card">
                  <div className="icon-wrap"><ClockIcon /></div>
                  <h4>Fast & Reliable</h4>
                  <p style={{ color: 'var(--muted)' }}>Quick screening results to aid decision-making.</p>
                </div>
                <div className="card">
                  <div className="icon-wrap"><EyeIcon /></div>
                  <h4>Patient-Friendly</h4>
                  <p style={{ color: 'var(--muted)' }}>Designed for easy use by clinicians and screening programs.</p>
                </div>
              </div>
            </div>

            <div style={{ width: 320 }}>
              <div style={{ padding: 12, borderRadius: 12, background: 'white', boxShadow: '0 12px 30px rgba(3,8,20,0.06)' }}>
                <h4 style={{ margin: 0 }}>Trusted By</h4>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
                  <img src="https://via.placeholder.com/60x36?text=Clinic" alt="clinic" />
                  <img src="https://via.placeholder.com/60x36?text=Hospital" alt="hospital" />
                  <img src="https://via.placeholder.com/60x36?text=Lab" alt="lab" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default Home;
