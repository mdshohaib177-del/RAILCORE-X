import React, { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Sidebar from './components/Sidebar';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const CacheLab = lazy(() => import('./pages/CacheLab'));
const VirtualMemory = lazy(() => import('./pages/VirtualMemory'));
const IEEE754 = lazy(() => import('./pages/IEEE754'));
const IOInterface = lazy(() => import('./pages/IOInterface'));
const PeakLoad = lazy(() => import('./pages/PeakLoad'));
const SimulationHistory = lazy(() => import('./pages/SimulationHistory'));
const Analytics = lazy(() => import('./pages/Analytics'));

function Layout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-navy-950 text-white">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyan-500/5 blur-3xl" />
      </div>

      {/* Grid pattern overlay */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10 opacity-30" style={{
        backgroundImage: `
          linear-gradient(rgba(50, 184, 255, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(50, 184, 255, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px'
      }} />

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <main
        className={`transition-all duration-300 ${
          sidebarCollapsed ? 'ml-[72px]' : 'ml-[280px]'
        } min-h-screen`}
      >
        {/* Top Bar */}
      <header className="fixed top-0 right-0 z-30 h-16 bg-[#2E3A2F] border-b border-[#485447] shadow-sm w-full">
          <div className="h-full flex items-center justify-between px-6">
            <div className="hidden sm:flex items-center gap-3">
           <h1 className="text-xl font-bold text-[#F8F6EE] tracking-tight">
                RAILCORE X
              </h1>
              <span className="text-xs font-medium px-2 py-1 rounded-full bg-[#485447] text-[#D9C9B2] border border-[#6B7F5B]">
                CONTROL ROOM
              </span>
            </div>
            <div className="flex-1 flex items-center justify-end gap-6 px-6">
              <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-xl bg-navy-900/50 border border-navy-700/50">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm font-medium text-emerald-400">System Online</span>
              </div>
              <div className="hidden lg:flex items-center gap-6">
                <div className="flex items-center gap-2 text-navy-300">
                  <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                  <span className="text-sm font-mono text-white">4 Cores</span>
                </div>
                <div className="w-px h-6 bg-navy-700" />
                <div className="flex items-center gap-2 text-navy-300">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" /></svg>
                  <span className="text-sm font-mono text-white">4 GB RAM</span>
                </div>
                <div className="w-px h-6 bg-navy-700" />
                <div className="flex items-center gap-2 text-navy-300">
                  <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  <span className="text-sm font-mono text-white">3.2 GHz</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <Suspense fallback={
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-12 h-12 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          {children}
        </Suspense>
      </main>

      <script dangerouslySetInnerHTML={{
        __html: `
          function updateClock() {
            const el = document.getElementById('clock');
            if (el) {
              el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            }
          }
          setInterval(updateClock, 1000);
          updateClock();
        `
      }} />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />}>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
          <Route path="/cache" element={<CacheLab />} />
          <Route path="/memory" element={<VirtualMemory />} />
          <Route path="/floating-point" element={<IEEE754 />} />
          <Route path="/io" element={<IOInterface />} />
          <Route path="/workload" element={<PeakLoad />} />
          <Route path="/history" element={<SimulationHistory />} />
          <Route path="/analytics/:id" element={<Analytics />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;