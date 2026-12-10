import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Wifi, Database, Cpu, Zap, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import simulationApi from '../api/simulation.api';

function SystemStatus() {
  const [cppStatus, setCppStatus] = useState('checking');
  const [lastCheck, setLastCheck] = useState(null);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const data = await simulationApi.health();
        setCppStatus(data.cpp_engine?.available ? 'online' : 'offline');
      } catch {
        setCppStatus('offline');
      }
      setLastCheck(new Date());
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (date) => {
    if (!date) return '--:--:--';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const statusConfig = {
    online: { label: 'System Online', color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: CheckCircle, pulse: true },
    offline: { label: 'System Offline', color: 'text-red-400', bg: 'bg-red-500/10', icon: AlertTriangle, pulse: false },
    checking: { label: 'Checking...', color: 'text-amber-400', bg: 'bg-amber-500/10', icon: Loader2, pulse: true },
  };

  const config = statusConfig[cppStatus];

  return (
    <div className="flex-1 flex items-center justify-end gap-6 px-6">
      {/* C++ Engine Status */}
      <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-xl bg-navy-900/50 border border-navy-700/50">
        <motion.div
          animate={config.pulse ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 2, repeat: Infinity }}
          className={`w-2.5 h-2.5 rounded-full ${config.pulse ? 'animate-pulse' : ''} ${config.color.replace('text-', 'bg-')}`}
        />
        <span className={`text-sm font-medium ${config.color}`}>{config.label}</span>
      </div>

      {/* Quick Stats */}
      <div className="hidden lg:flex items-center gap-6">
        <div className="flex items-center gap-2 text-navy-300">
          <Cpu size={16} className="text-cyan-400" />
          <span className="text-sm font-mono text-white">4 Cores</span>
        </div>
        <div className="w-px h-6 bg-navy-700" />
        <div className="flex items-center gap-2 text-navy-300">
          <Database size={16} className="text-emerald-400" />
          <span className="text-sm font-mono text-white">4 GB RAM</span>
        </div>
        <div className="w-px h-6 bg-navy-700" />
        <div className="flex items-center gap-2 text-navy-300">
          <Zap size={16} className="text-amber-400" />
          <span className="text-sm font-mono text-white">3.2 GHz</span>
        </div>
      </div>

      {/* Time */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900/50 border border-navy-700/50">
        <Wifi size={16} className="text-navy-400" />
        <span className="text-sm font-mono text-white tabular-nums">{formatTime(lastCheck)}</span>
      </div>
    </div>
  );
}

export default SystemStatus;