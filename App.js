import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Home from './Home';
import EarlyDetection from './pages/EarlyDetection';   // ensure the filename & path match exactly (case-sensitive)
import Classification from './pages/Classification';   // same here
import Pipeline from './pages/Pipeline';               // optional page you added

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/early-detection" element={<EarlyDetection />} />
        <Route path="/classification" element={<Classification />} />
        <Route path="/pipeline" element={<Pipeline />} />
      </Routes>
    </Router>
  );
}