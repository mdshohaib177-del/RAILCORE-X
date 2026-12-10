import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  Cpu,
  BarChart3,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

const INITIAL_CONFIG = {
  l1_size: 32768,
  l1_associativity: 4,
  l1_replacement: 'LRU',
  l2_size: 524288,
  l2_associativity: 8,
  l2_replacement: 'LRU',
  l3_size: 8388608,
  l3_associativity: 16,
  l3_replacement: 'FIFO'
};

const CACHE_LEVELS = [
  { key: 'l1', name: 'L1 Cache', color: 'text-cyan-400', gradient: 'from-cyan-500 to-blue-500', icon: Cpu },
  { key: 'l2', name: 'L2 Cache', color: 'text-blue-400', gradient: 'from-blue-500 to-indigo-500', icon: Cpu },
  { key: 'l3', name: 'L3 Cache', color: 'text-purple-400', gradient: 'from-purple-500 to-violet-500', icon: Cpu }
];

function formatRatio(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
}

function formatNumber(value) {
  if (value === undefined || value === null || value === '') return '—';
  return Number(value).toLocaleString();
}

function CacheLab() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  const updateConfig = (key, value) => {
    setConfig(previous => ({ ...previous, [key]: value }));
  };

  const handleRunSimulation = async () => {
    setIsRunning(true);
    setError('');
    setResult(null);

    const payload = {
      cache: {
        l1_size: Number(config.l1_size),
        l1_block_size: 64,
        l1_associativity: Number(config.l1_associativity),
        l1_replacement: config.l1_replacement,
        l2_size: Number(config.l2_size),
        l2_block_size: 64,
        l2_associativity: Number(config.l2_associativity),
        l2_replacement: config.l2_replacement,
        l3_size: Number(config.l3_size),
        l3_block_size: 64,
        l3_associativity: Number(config.l3_associativity),
        l3_replacement: config.l3_replacement
      },
      workload: {
        request_count: 100,
        pattern: 'sequential',
        seed: 42
      }
    };

    try {
      const data = await simulationApi.runSimulation(payload);
      if (!data || data.status === 'failed' || data.error) {
        throw new Error(data?.error || 'The simulation engine reported a failure.');
      }
      setResult(data);
    } catch (err) {
      const details = err.response?.data?.details;
      setError(
        Array.isArray(details)
          ? details.join(', ')
          : err.response?.data?.message || err.response?.data?.error || err.message || 'Unable to run simulation.'
      );
    } finally {
      setIsRunning(false);
    }
  };

  const cacheStats = result?.cache_stats || {};

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="min-h-screen pt-20 pb-8 px-6 lg:px-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 mb-6 text-navy-300 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
              <Cpu size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Cache Lab</h1>
              <p className="text-navy-300">Configure and evaluate the L1, L2 and L3 cache hierarchy</p>
            </div>
          </div>
        </div>

        {/* Configuration Section */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Cpu size={22} className="text-cyan-400" />
              Cache Configuration
            </h2>
            <button
              onClick={() => setExpanded(!expanded)}
              className="btn-ghost"
            >
              {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expanded ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                  {CACHE_LEVELS.map(level => {
                    const Icon = level.icon;
                    return (
                      <div
                        key={level.key}
                        className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5"
                      >
                        <div className="flex items-center gap-2 mb-5">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${level.gradient} flex items-center justify-center`}>
                            <Icon size={20} className="text-white" />
                          </div>
                          <h3 className={`text-lg font-semibold ${level.color}`}>{level.name}</h3>
                        </div>

                        <div className="space-y-5">
                          <div>
                            <label className="label">Size (KB)</label>
                            <input
                              type="number"
                              min={level.key === 'l1' ? 1 : level.key === 'l2' ? 16 : 1024}
                              value={config[`${level.key}_size`] / 1024}
                              onChange={e => updateConfig(`${level.key}_size`, Number(e.target.value) * 1024)}
                              className="input"
                            />
                          </div>

                          <div>
                            <label className="label">Associativity</label>
                            <select
                              value={config[`${level.key}_associativity`]}
                              onChange={e => updateConfig(`${level.key}_associativity`, Number(e.target.value))}
                              className="select"
                            >
                              {[1, 2, 4, 8, 16, 32].map(value => (
                                <option key={value} value={value}>{value}-way</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="label">Replacement Policy</label>
                            <select
                              value={config[`${level.key}_replacement`]}
                              onChange={e => updateConfig(`${level.key}_replacement`, e.target.value)}
                              className="select"
                            >
                              <option value="LRU">LRU</option>
                              <option value="FIFO">FIFO</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleRunSimulation}
                  disabled={isRunning}
                  className="btn-primary w-full sm:w-auto"
                >
                  {isRunning ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Running Simulation...
                    </>
                  ) : (
                    <>
                      <Play size={19} />
                      Run Simulation
                    </>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex gap-3"
          >
            <AlertCircle size={22} className="shrink-0" />
            <div>
              <h3 className="font-semibold">Simulation Error</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Results */}
        {result && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <Activity size={24} className="text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Simulation Results</h2>
            </div>

            {/* Cache Level Results */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              {CACHE_LEVELS.map(level => {
                const stats = cacheStats[level.key] || {};
                const Icon = level.icon;
                return (
                  <div key={level.key} className="section card-hover">
                    <div className="flex items-center gap-2 mb-5">
                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${level.gradient} flex items-center justify-center`}>
                        <Icon size={20} className="text-white" />
                      </div>
                      <h3 className={`text-lg font-semibold ${level.color}`}>{level.name}</h3>
                    </div>

                    <div className="space-y-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-navy-300">Accesses</span>
                        <span className="text-white font-mono">{formatNumber(stats.accesses)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-navy-300">Hits</span>
                        <span className="text-emerald-400 font-mono">{formatNumber(stats.hits)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-navy-300">Misses</span>
                        <span className="text-red-400 font-mono">{formatNumber(stats.misses)}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-navy-700/50">
                        <span className="text-navy-300">Hit Ratio</span>
                        <span className="text-white font-semibold text-lg">{formatRatio(stats.hit_ratio)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <div className="section card-hover">
              <h3 className="section-title">Simulation Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <p className="text-sm text-navy-400">Total Cycles</p>
                  <p className="text-3xl font-bold text-cyan-400 mt-1">{formatNumber(result.summary?.total_cycles)}</p>
                </div>
                <div>
                  <p className="text-sm text-navy-400">Average Memory Access Time</p>
                  <p className="text-3xl font-bold text-blue-400 mt-1">{cacheStats.amat ?? '—'} cycles</p>
                </div>
                <div>
                  <p className="text-sm text-navy-400">Status</p>
                  <p className="text-3xl font-bold text-emerald-400 mt-1">{result.status || 'Completed'}</p>
                </div>
              </div>
            </div>

            {/* Navigation to Analytics */}
            <div className="mt-6 text-center">
              <Link
                to={`/analytics/${result.simulation_id}`}
                className="btn-secondary inline-flex"
              >
                <BarChart3 size={18} />
                View Detailed Analytics
              </Link>
            </div>
          </motion.section>
        )}
      </div>
    </motion.div>
  );
}

export default CacheLab;