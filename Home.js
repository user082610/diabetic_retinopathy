import React from 'react';
import { Link } from 'react-router-dom';
import { ChipIcon, ClockIcon, EyeIcon } from './Icons';

// Images for retina
const normalImg = process.env.PUBLIC_URL + '/images/retina/normal.jpg';
const mildImg = process.env.PUBLIC_URL + '/images/retina/mild.jpg';
const proliferativeImg = process.env.PUBLIC_URL + '/images/retina/proliferative.jpg';
const FALLBACK = 'https://via.placeholder.com/800x600?text=Retina+image';

// Quotes for fade-in
const QUOTES = [
  "“Early detection saves vision — timely intervention makes all the difference.”",
  "“AI-assisted screening for more accurate, faster diabetic retinopathy diagnosis.”",
  "“Empowering clinicians and patients with smart retina analysis tools.”"
];

class Home extends React.Component {
  state = {
    images: [
      { src: normalImg, caption: 'Normal Retina' },
      { src: mildImg, caption: 'Mild DR' },
      { src: proliferativeImg, caption: 'Proliferative DR' }
    ],
    index: 0,
    paused: false,
    quoteIndex: 0,
    quoteVisible: true,
  };

  componentDidMount() {
    this.imageTimer = setInterval(() => {
      if (!this.state.paused) {
        this.setState(({ index, images }) => ({
          index: (index + 1) % images.length,
        }));
      }
    }, 3500);

    this.quoteTimer = setInterval(() => {
      this.setState(({ quoteVisible }) => ({ quoteVisible: false }));
      setTimeout(() => {
        this.setState(({ quoteIndex, quoteVisible }) => ({
          quoteIndex: (quoteIndex + 1) % QUOTES.length,
          quoteVisible: true,
        }));
      }, 600);
    }, 6000);
  }

  componentWillUnmount() {
    clearInterval(this.imageTimer);
    clearInterval(this.quoteTimer);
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
    const { images, index, quoteIndex, quoteVisible } = this.state;

    return (
      <div className="container">
        {/* Hero Section */}
        <div className="hero" role="main">
          <div className="hero-left">
            <h1 className="hero-title">Diabetic Retinopathy Detection and Classification</h1>
            <p className="hero-sub">
              A calm, clinician‑friendly UI for AI‑assisted screening. Upload a retinal photo and get a clear, actionable
              answer in seconds, with the option to dive deeper when you need to.
            </p>
          </div>

          <div
            className="gallery"
            aria-hidden="true"
            onMouseEnter={this.handleMouseEnter}
            onMouseLeave={this.handleMouseLeave}
            style={{ width: 420, height: 320, flexShrink: 0 }}
          >
            <img
              key={images[index].src}
              src={images[index].src}
              alt={images[index].caption}
              onError={this.onImgError}
              style={{
                width: '420px',
                height: '320px',
                objectFit: 'cover',
                borderRadius: '12px',
                boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                transition: 'opacity .6s ease',
                display: 'block',
              }}
              loading="eager"
              decoding="async"
            />
            <div className="gallery-caption">{images[index].caption}</div>
          </div>
        </div>

        {/* Centered Project Description */}
        <div className="centered-desc">
          <p>
            This project turns model outputs into something practical you can use in clinic. It prioritizes fast
            screening for early signs of retinopathy, while still offering a transparent, step‑by‑step view of how a
            decision was reached.
          </p>
          <p>
            The experience is designed to be simple on the surface and thorough when you go looking: quick answers
            first, rich context on demand.
          </p>
        </div>

        {/* How This Works Section */}
        <section className="how-it-works">
          <h2>How This Works</h2>
          <div className="boxes">
            <div className="box">
              <ChipIcon />
              <h4>Image Upload</h4>
              <p>
                Start with a single retinal image (JPG/PNG). A preview appears instantly so you can confirm the right
                file before analysis begins.
              </p>
            </div>
            <div className="box">
              <ClockIcon />
              <h4>AI Screening</h4>
              <p>
                Behind the scenes, the backend prepares and analyzes the image, returning interpretable visuals and
                probabilities that keep you in the loop.
              </p>
            </div>
            <div className="box">
              <EyeIcon />
              <h4>Results & Classification</h4>
              <p>
                You’ll see a concise result right away, plus a deeper classification view with stepwise images and a
                downloadable PDF when you want more detail.
              </p>
            </div>
          </div>
        </section>

        {/* Project Tour (short narrative about the pages) */}
        <section className="how-it-works" aria-label="Project tour">
          <h2>Project Tour</h2>
          <div className="boxes">
            <div className="box" style={{ alignItems: 'flex-start' }}>
              <h4 style={{ marginTop: 0 }}>Early Detection</h4>
              <p>
                The fastest way to a first answer. Upload an image and receive a succinct outcome with a directional
                risk bar, plus a one‑page PDF you can attach to the record.
              </p>
            </div>
            <div className="box" style={{ alignItems: 'flex-start' }}>
              <h4 style={{ marginTop: 0 }}>Full Classification</h4>
              <p>
                When you need depth, this view steps through preprocessing, attention, segmentation, and landmarks, and
                summarizes confidence with clear probability bars. Export a concise two‑page PDF.
              </p>
            </div>
            <div className="box" style={{ alignItems: 'flex-start' }}>
              <h4 style={{ marginTop: 0 }}>Pipeline Demo</h4>
              <p>
                A presentation‑ready walkthrough of the same pipeline. It uses real outputs when available and a safe
                mock fallback otherwise, so demos never break.
              </p>
            </div>
          </div>
        </section>

        {/* Quotes + Buttons Section */}
        <section className="quotes-buttons">
          <blockquote className={`quote-text ${quoteVisible ? 'fade-in' : 'fade-out'}`}>
            {QUOTES[quoteIndex]}
          </blockquote>
          <div className="btn-group">
            <Link to="/early-detection">
              <button className="btn">Early Detection</button>
            </Link>
            <Link to="/classification">
              <button className="btn secondary">Full Classification</button>
            </Link>
          </div>
        </section>

        {/* Stats Strip */}
        <div className="stats-strip" role="region" aria-label="Key statistics">
          <div className="stat animate">
            <div style={{ fontSize: 24 }}>95%</div>
            <small>Accuracy</small>
          </div>
          <div className="stat animate" style={{ animationDelay: '0.2s' }}>
            <div style={{ fontSize: 24 }}>10,000+</div>
            <small>Images Tested</small>
          </div>
          <div className="stat animate" style={{ animationDelay: '0.4s' }}>
            <div style={{ fontSize: 24 }}>50+</div>
            <small>Clinics</small>
          </div>
        </div>

        {/* Footer */}
        <footer className="footer">
          <div className="container">
            <p>© {new Date().getFullYear()} RetinaCare. All rights reserved.</p>
            <nav className="footer-nav">
              <Link to="/">Home</Link>
              <Link to="/early-detection">Early Detection</Link>
              <Link to="/classification">Classification</Link>
              <Link to="/pipeline">Pipeline</Link>
            </nav>
          </div>
        </footer>
      </div>
    );
  }
}

export default Home;
