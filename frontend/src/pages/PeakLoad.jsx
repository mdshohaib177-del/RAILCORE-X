import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  Zap,
  BarChart3,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Settings,
  Database,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

const INITIAL_CONFIG = {
  request_count: 1000,
  pattern: 'hotspot',
  seed: 42,
  fare_base: 150.0,
  tax_rate: 0.18,
  reservation_charge: 25.0
};

const PATTERNS = [
  { value: 'sequential', label: 'Sequential', desc: 'Train numbers 1-9999 in order' },
  { value: 'random', label: 'Random', desc: 'Random access across all routes' },
  { value: 'repetitive', label: 'Repetitive', desc: 'Repeated requests for popular trains' },
  { value: 'hotspot', label: 'Hotspot', desc: 'Skewed distribution (popular routes dominant)' },
];

function formatNumber(value) {
  if (value === undefined || value === null || value === '') return '—';
  return Number(value).toLocaleString();
}

function formatRatio(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
}

function PeakLoad() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [configExpanded, setConfigExpanded] = useState(true);

  const updateConfig = (key, value) => {
    setConfig(previous => ({ ...previous, [key]: value }));
  };

  const handleRun = async () => {
    setRunning(true);
    setError('');
    setResult(null);

    try {
      const payload = {
        workload: {
          request_count: Number(config.request_count),
          pattern: config.pattern,
          seed: Number(config.seed),
          fare_base: Number(config.fare_base),
          tax_rate: Number(config.tax_rate),
          reservation_charge: Number(config.reservation_charge)
        },
        cache: {
          l1_size: 32768,
          l1_block_size: 64,
          l1_associativity: 4,
          l1_replacement: 'LRU',
          l2_size: 524288,
          l2_block_size: 64,
          l2_associativity: 8,
          l2_replacement: 'LRU',
          l3_size: 8388608,
          l3_block_size: 64,
          l3_associativity: 16,
          l3_replacement: 'FIFO'
        },
        memory: {
          page_size: 4096,
          physical_memory_mb: 4096,
          swap_size_mb: 2048,
          tlb_size: 64,
          tlb_replacement: 'LRU',
          page_replacement: 'LRU'
        },
        io: {
          dma_enabled: true,
          interrupt_latency_cycles: 4,
          dma_bandwidth_bytes: 1000000000,
          programmed_io_cycles_per_byte: 1,
          device_latency_cycles: 10,
          interrupt_vector_base: 128
        }
      };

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
      setRunning(false);
    }
  };

  const cacheStats = result?.cache_stats || {};
  const ioStats = result?.io_stats || {};
  const memoryStats = result?.memory_stats || {};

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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
              <Zap size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Peak Load Simulator</h1>
              <p className="text-navy-300">Simulate railway booking traffic patterns under heavy load</p>
            </div>
          </div>
        </div>

        {/* Configuration Section */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Settings size={22} className="text-yellow-400" />
              Workload Configuration
            </h2>
            <button
              onClick={() => setConfigExpanded(!configExpanded)}
              className="btn-ghost"
            >
              {configExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{configExpanded ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {configExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
                  {/* Request Count */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">Request Count</label>
                    <div className="space-y-3">
                      <input
                        type="range"
                        min="100"
                        max="10000"
                        step="100"
                        value={config.request_count}
                        onChange={e => updateConfig('request_count', parseInt(e.target.value))}
                        className="w-full h-2 bg-navy-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                      />
                      <div className="flex justify-between text-sm text-navy-400">
                        <span>100 requests</span>
                        <span className="font-mono text-white">{formatNumber(config.request_count)} requests</span>
                        <span>10,000 requests</span>
                      </div>
                    </div>
                  </div>

                  {/* Access Pattern */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">Access Pattern</label>
                    <select
                      value={config.pattern}
                      onChange={e => updateConfig('pattern', e.target.value)}
                      className="select mb-3"
                    >
                      {PATTERNS.map(p => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </select>
                    <p className="text-xs text-navy-500">
                      {PATTERNS.find(p => p.value === config.pattern)?.desc}
                    </p>
                  </div>

                  {/* Random Seed */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">Random Seed</label>
                    <input
                      type="number"
                      value={config.seed}
                      onChange={e => updateConfig('seed', parseInt(e.target.value))}
                      min="1"
                      max="10000"
                      className="input font-mono"
                    />
                    <p className="text-xs text-navy-500 mt-2">For reproducible simulations</p>
                  </div>

                  {/* Fare Base */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">Base Fare (₹)</label>
                    <input
                      type="number"
                      value={config.fare_base}
                      onChange={e => updateConfig('fare_base', parseFloat(e.target.value))}
                      min="0"
                      max="10000"
                      step="0.01"
                      className="input font-mono"
                    />
                  </div>

                  {/* Tax Rate */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">GST Rate (%)</label>
                    <input
                      type="number"
                      value={config.tax_rate * 100}
                      onChange={e => updateConfig('tax_rate', parseFloat(e.target.value) / 100)}
                      min="0"
                      max="50"
                      step="0.1"
                      className="input font-mono"
                    />
                  </div>

                  {/* Reservation Charge */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <label className="label">Reservation Charge (₹)</label>
                    <input
                      type="number"
                      value={config.reservation_charge}
                      onChange={e => updateConfig('reservation_charge', parseFloat(e.target.value))}
                      min="0"
                      max="1000"
                      step="0.01"
                      className="input font-mono"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running}
                  className="btn-primary w-full sm:w-auto"
                >
                  {running ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Running Simulation...
                    </>
                  ) : (
                    <>
                      <Play size={19} />
                      Start Peak Load Simulation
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

            {/* Summary Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Total Cycles</p>
                <p className="text-3xl font-bold text-cyan-400 mt-1">{formatNumber(result.summary?.total_cycles)}</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Total Fare</p>
                <p className="text-3xl font-bold text-amber-400 mt-1">₹{formatNumber(result.summary?.total_fare || 0)}</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Elapsed Time</p>
                <p className="text-3xl font-bold text-blue-400 mt-1">{result.summary?.elapsed_ms ?? '—'} ms</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Status</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">{result.status || 'Completed'}</p>
              </div>
            </div>

            {/* Cache Performance */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                    <Database size={20} className="text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-cyan-400">L1 Cache</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">Accesses</span><span className="font-mono text-white">{formatNumber(cacheStats.l1?.accesses)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Hits</span><span className="font-mono text-emerald-400">{formatNumber(cacheStats.l1?.hits)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Misses</span><span className="font-mono text-red-400">{formatNumber(cacheStats.l1?.misses)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Hit Ratio</span><span className="font-mono text-emerald-400 font-semibold">{formatRatio(cacheStats.l1?.hit_ratio)}</span></div>
                </div>
              </div>

              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Database size={20} className="text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-blue-400">L2 Cache</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">Accesses</span><span className="font-mono text-white">{formatNumber(cacheStats.l2?.accesses)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Hits</span><span className="font-mono text-emerald-400">{formatNumber(cacheStats.l2?.hits)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Misses</span><span className="font-mono text-red-400">{formatNumber(cacheStats.l2?.misses)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Hit Ratio</span><span className="font-mono text-emerald-400 font-semibold">{formatRatio(cacheStats.l2?.hit_ratio)}</span></div>
                </div>
              </div>

              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Database size={20} className="text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-purple-400">L3 Cache</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">Accesses</span><span className="font-mono text-white">{formatNumber(cacheStats.l3?.accesses)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Hits</span><span className="font-mono text-emerald-400">{formatNumber(cacheStats.l3?.hits)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Misses</span><span className="font-mono text-red-400">{formatNumber(cacheStats.l3?.misses)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Hit Ratio</span><span className="font-mono text-emerald-400 font-semibold">{formatRatio(cacheStats.l3?.hit_ratio)}</span></div>
                </div>
              </div>
            </div>

            {/* Memory & I/O Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              {/* Virtual Memory */}
              {memoryStats && Object.keys(memoryStats).length > 0 && (
                <div className="section card-hover">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                      <Database size={20} className="text-purple-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-purple-400">Virtual Memory</h3>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-navy-300">Total Accesses</span><span className="font-mono text-white">{formatNumber(memoryStats.total_accesses)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">Page Faults</span><span className="font-mono text-red-400">{formatNumber(memoryStats.page_faults)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">TLB Hits</span><span className="font-mono text-emerald-400">{formatNumber(memoryStats.tlb_hits)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">TLB Misses</span><span className="font-mono text-yellow-400">{formatNumber(memoryStats.tlb_misses)}</span></div>
                    <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">TLB Hit Ratio</span><span className="font-mono text-emerald-400 font-semibold">{formatRatio(memoryStats.tlb_hit_ratio)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">Avg Memory Access Time</span><span className="font-mono text-cyan-400">{memoryStats.avg_memory_access_time ?? '—'} cycles</span></div>
                  </div>
                </div>
              )}

              {/* I/O Stats */}
              {ioStats && Object.keys(ioStats).length > 0 && (
                <div className="section card-hover">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <Zap size={20} className="text-orange-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-orange-400">I/O Performance</h3>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-navy-300">PIO Elapsed Cycles</span><span className="font-mono text-white">{formatNumber(ioStats.pio?.total_elapsed_cycles)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">Interrupt Elapsed</span><span className="font-mono text-white">{formatNumber(ioStats.interrupt?.total_elapsed_cycles)}</span></div>
                    <div className="flex justify-between"><span className="text-navy-300">DMA Elapsed Cycles</span><span className="font-mono text-white">{formatNumber(ioStats.dma?.total_elapsed_cycles)}</span></div>
                    <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Best Method</span><span className="font-mono text-emerald-400 font-semibold">{ioStats.comparison?.best_method || '—'}</span></div>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation to Analytics */}
            <div className="text-center">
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

export default PeakLoad;