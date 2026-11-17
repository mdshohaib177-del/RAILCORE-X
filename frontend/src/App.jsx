import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CacheLab from './pages/CacheLab';
import VirtualMemory from './pages/VirtualMemory';
import IEEE754 from './pages/IEEE754';
import IOInterface from './pages/IOInterface';
import PeakLoad from './pages/PeakLoad';
import SimulationHistory from './pages/SimulationHistory';
import Analytics from './pages/Analytics';

function App() {
  return (
    <div className="min-h-screen bg-background text-gray-100">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/cache" element={<CacheLab />} />
          <Route path="/memory" element={<VirtualMemory />} />
          <Route path="/floating-point" element={<IEEE754 />} />
          <Route path="/io" element={<IOInterface />} />
          <Route path="/workload" element={<PeakLoad />} />
          <Route path="/history" element={<SimulationHistory />} />
          <Route path="/analytics/:id" element={<Analytics />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;