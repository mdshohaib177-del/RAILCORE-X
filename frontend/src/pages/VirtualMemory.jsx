import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  HardDrive,
  ChevronDown,
  ChevronUp,
  Database,
  Cpu,
  Zap,
  Clock,
  BarChart3,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

const INITIAL_CONFIG = {
  page_size: 4096,
  physical_memory_mb: 4096,
  swap_size_mb: 2048,
  tlb_size: 64,
  tlb_replacement: 'LRU',
  page_replacement: 'LRU'
};

const VM_CONFIGS = [
  { key: 'page_size', name: 'Page Size', unit: 'KB', options: [1, 2, 4, 8, 16, 32, 64], icon: Database },
  { key: 'physical_memory_mb', name: 'Physical Memory', unit: 'MB', options: [256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536], icon: Cpu },
  { key: 'swap_size_mb', name: 'Swap Size', unit: 'MB', options: [256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536], icon: Database },
  { key: 'tlb_size', name: 'TLB Size', unit: 'entries', options: [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096], icon: Zap }
];

const REPLACEMENT_POLICIES = ['LRU', 'FIFO'];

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

function VirtualMemory() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [workload, setWorkload] = useState({ request_count: 100, pattern: 'hotspot', seed: 42 });
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  const updateConfig = (key, value) => {
    setConfig(previous => ({ ...previous, [key]: value }));
  };

  const updateWorkload = (key, value) => {
    setWorkload(previous => ({ ...previous, [key]: value }));
  };

  const handleRunSimulation = async () => {
    setIsRunning(true);
    setError('');
    setResult(null);

    const payload = {
      memory: {
        page_size: Number(config.page_size) * 1024,
        physical_memory_mb: Number(config.physical_memory_mb),
        swap_size_mb: Number(config.swap_size_mb),
        tlb_size: Number(config.tlb_size),
        tlb_replacement: config.tlb_replacement,
        page_replacement: config.page_replacement
      },
      workload: {
        request_count: Number(workload.request_count),
        pattern: workload.pattern,
        seed: Number(workload.seed)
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

  const vmStats = result?.vm_stats || {};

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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
              <HardDrive size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Virtual Memory</h1>
              <p className="text-navy-300">Configure and evaluate TLB, page tables, and page replacement algorithms</p>
            </div>
          </div>
        </div>

        {/* Configuration Section */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <HardDrive size={22} className="text-emerald-400" />
              Virtual Memory Configuration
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                  {VM_CONFIGS.map(vmConfig => {
                    const Icon = vmConfig.icon;
                    return (
                      <div key={vmConfig.key} className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                            <Icon size={18} className="text-emerald-400" />
                          </div>
                          <h3 className="text-lg font-semibold text-white">{vmConfig.name}</h3>
                        </div>

                        <label className="label">{vmConfig.name} ({vmConfig.unit})</label>
                        <select
                          value={config[vmConfig.key]}
                          onChange={e => updateConfig(vmConfig.key, Number(e.target.value))}
                          className="select"
                        >
                          {vmConfig.options.map(value => (
                            <option key={value} value={value}>{value} {vmConfig.unit}</option>
                          ))}
                        </select>
                      </div>
                    );
                  })}

                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-9 h-9 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                        <Cpu size={18} className="text-cyan-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">TLB Replacement</h3>
                    </div>

                    <label className="label">Policy</label>
                    <select
                      value={config.tlb_replacement}
                      onChange={e => updateConfig('tlb_replacement', e.target.value)}
                      className="select"
                    >
                      {REPLACEMENT_POLICIES.map(policy => (
                        <option key={policy} value={policy}>{policy}</option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-9 h-9 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Database size={18} className="text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Page Replacement</h3>
                    </div>

                    <label className="label">Policy</label>
                    <select
                      value={config.page_replacement}
                      onChange={e => updateConfig('page_replacement', e.target.value)}
                      className="select"
                    >
                      {REPLACEMENT_POLICIES.map(policy => (
                        <option key={policy} value={policy}>{policy}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-navy-700/50">
                  <h3 className="section-title mb-5">Workload Configuration</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                      <label className="label">Request Count</label>
                      <input
                        type="number"
                        value={workload.request_count}
                        onChange={e => updateWorkload('request_count', parseInt(e.target.value))}
                        min="100"
                        max="10000000"
                        className="input"
                      />
                    </div>
                    <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                      <label className="label">Access Pattern</label>
                      <select
                        value={workload.pattern}
                        onChange={e => updateWorkload('pattern', e.target.value)}
                        className="select"
                      >
                        <option value="sequential">Sequential</option>
                        <option value="random">Random</option>
                        <option value="repetitive">Repetitive</option>
                        <option value="hotspot">Hotspot</option>
                      </select>
                    </div>
                    <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                      <label className="label">Random Seed</label>
                      <input
                        type="number"
                        value={workload.seed}
                        onChange={e => updateWorkload('seed', parseInt(e.target.value))}
                        min="1"
                        max="1000000"
                        className="input"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunSimulation}
                  disabled={isRunning}
                  className="btn-primary w-full sm:w-auto mt-6"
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
              {/* TLB Statistics */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                    <Zap size={20} className="text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-cyan-400">TLB Statistics</h3>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-navy-300">TLB Hits</span>
                    <span className="text-emerald-400 font-mono">{formatNumber(vmStats.tlb_hits)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">TLB Misses</span>
                    <span className="text-red-400 font-mono">{formatNumber(vmStats.tlb_misses)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">TLB Hit Ratio</span>
                    <span className="text-white font-semibold text-lg">{formatRatio(vmStats.tlb_hit_ratio)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50">
                    <span className="text-navy-300">Total TLB Accesses</span>
                    <span className="text-white font-mono font-semibold">{formatNumber((vmStats.tlb_hits || 0) + (vmStats.tlb_misses || 0))}</span>
                  </div>
                </div>
              </div>

              {/* Page Statistics */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Database size={20} className="text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-blue-400">Page Statistics</h3>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-navy-300">Page Faults</span>
                    <span className="text-red-400 font-mono">{formatNumber(vmStats.page_faults)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">Page Walks</span>
                    <span className="text-yellow-400 font-mono">{formatNumber(vmStats.page_walks)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">Page Replacements</span>
                    <span className="text-orange-400 font-mono">{formatNumber(vmStats.page_replacements)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50">
                    <span className="text-navy-300">Page Fault Rate</span>
                    <span className="text-white font-semibold text-lg">
                      {vmStats.tlb_hits && vmStats.tlb_misses
                        ? formatRatio(vmStats.page_faults / (vmStats.tlb_hits + vmStats.tlb_misses))
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Memory Configuration */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Cpu size={20} className="text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-purple-400">Memory Configuration</h3>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-navy-300">Page Size</span>
                    <span className="text-white font-mono">{formatNumber(config.page_size)} KB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">Physical Memory</span>
                    <span className="text-white font-mono">{formatNumber(config.physical_memory_mb)} MB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">Swap Size</span>
                    <span className="text-white font-mono">{formatNumber(config.swap_size_mb)} MB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">TLB Size</span>
                    <span className="text-white font-mono">{formatNumber(config.tlb_size)} entries</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy-300">TLB Replacement</span>
                    <span className="text-white font-mono">{config.tlb_replacement}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50">
                    <span className="text-navy-300">Page Replacement</span>
                    <span className="text-white font-mono">{config.page_replacement}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="section card-hover mb-6">
              <h3 className="section-title">Simulation Summary</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
                <div>
                  <p className="text-sm text-navy-400">Total Cycles</p>
                  <p className="text-3xl font-bold text-cyan-400 mt-1">{formatNumber(result.summary?.total_cycles)}</p>
                </div>
                <div>
                  <p className="text-sm text-navy-400">Elapsed Time</p>
                  <p className="text-3xl font-bold text-blue-400 mt-1">{result.summary?.elapsed_ms ?? '—'} ms</p>
                </div>
                <div>
                  <p className="text-sm text-navy-400">Total Fare</p>
                  <p className="text-3xl font-bold text-purple-400 mt-1">₹{(result.summary?.total_fare || 0).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-navy-400">Status</p>
                  <p className="text-3xl font-bold text-emerald-400 mt-1">{result.status || 'Completed'}</p>
                </div>
              </div>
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

export default VirtualMemory;