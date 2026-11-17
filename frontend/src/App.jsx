import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const CacheLab = lazy(() => import('./pages/CacheLab'));
const VirtualMemory = lazy(() => import('./pages/VirtualMemory'));
const IEEE754 = lazy(() => import('./pages/IEEE754'));
const IOInterface = lazy(() => import('./pages/IOInterface'));
const PeakLoad = lazy(() => import('./pages/PeakLoad'));
const SimulationHistory = lazy(() => import('./pages/SimulationHistory'));
const Analytics = lazy(() => import('./pages/Analytics'));

function App() {
  return (
    <div className="min-h-screen bg-background text-gray-100">
      <BrowserRouter>
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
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
        </Suspense>
      </BrowserRouter>
    </div>
  );
}

export default App;