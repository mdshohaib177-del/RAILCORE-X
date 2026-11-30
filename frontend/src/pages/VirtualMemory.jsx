import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  HardDrive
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
  { key: 'page_size', name: 'Page Size', unit: 'KB', options: [1, 2, 4, 8, 16, 32, 64] },
  { key: 'physical_memory_mb', name: 'Physical Memory', unit: 'MB', options: [256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536] },
  { key: 'swap_size_mb', name: 'Swap Size', unit: 'MB', options: [256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536] },
  { key: 'tlb_size', name: 'TLB Size', unit: 'entries', options: [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096] }
];

const REPLACEMENT_POLICIES = ['LRU', 'FIFO'];

function formatRatio(value) {
  if (value === undefined || value === null || value === '') {
    return '—';
  }

  const number = Number(value);
  if (!Number.isFinite(number)) return '—';

  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
}

function formatNumber(value) {
  if (value === undefined || value === null || value === '') {
    return '—';
  }
  return Number(value).toLocaleString();
}

function VirtualMemory() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [workload, setWorkload] = useState({ request_count: 100, pattern: 'hotspot', seed: 42 });
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const updateConfig = (key, value) => {
    setConfig(previous => ({
      ...previous,
      [key]: value
    }));
  };

  const updateWorkload = (key, value) => {
    setWorkload(previous => ({
      ...previous,
      [key]: value
    }));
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
        throw new Error(
          data?.error || 'The simulation engine reported a failure.'
        );
      }

      setResult(data);
    } catch (err) {
      const details = err.response?.data?.details;

      setError(
        Array.isArray(details)
          ? details.join(', ')
          : err.response?.data?.message ||
            err.response?.data?.error ||
            err.message ||
            'Unable to run simulation.'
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
      className="min-h-screen p-6 lg:p-8"
    >
      <div className="max-w-6xl mx-auto">

        <Link
          to="/"
          className="inline-flex items-center gap-2 mb-8 text-primary hover:text-cyan-400 transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <HardDrive size={30} className="text-cyan-400" />
            <h1 className="text-3xl font-bold text-primary">
              Virtual Memory
            </h1>
          </div>
          <p className="text-gray-400">
            Configure and evaluate TLB, page tables, and page replacement algorithms.
          </p>
        </div>

        <section className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
          <h2 className="text-xl font-semibold text-primary mb-6">
            Virtual Memory Configuration
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {VM_CONFIGS.map(vmConfig => (
              <div
                key={vmConfig.key}
                className="rounded-xl bg-background/70 border border-primary/20 p-5"
              >
                <h3 className="text-lg font-semibold text-primary mb-5">
                  {vmConfig.name}
                </h3>

                <label className="block text-sm text-gray-400 mb-2">
                  {vmConfig.name} ({vmConfig.unit})
                </label>
                <select
                  value={config[vmConfig.key]}
                  onChange={e => updateConfig(vmConfig.key, Number(e.target.value))}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
                >
                  {vmConfig.options.map(value => (
                    <option key={value} value={value}>
                      {value} {vmConfig.unit}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div className="rounded-xl bg-background/70 border border-primary/20 p-5">
              <h3 className="text-lg font-semibold text-primary mb-5">
                TLB Replacement
              </h3>

              <label className="block text-sm text-gray-400 mb-2">
                Policy
              </label>
              <select
                value={config.tlb_replacement}
                onChange={e => updateConfig('tlb_replacement', e.target.value)}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
              >
                {REPLACEMENT_POLICIES.map(policy => (
                  <option key={policy} value={policy}>
                    {policy}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-background/70 border border-primary/20 p-5">
              <h3 className="text-lg font-semibold text-primary mb-5">
                Page Replacement
              </h3>

              <label className="block text-sm text-gray-400 mb-2">
                Policy
              </label>
              <select
                value={config.page_replacement}
                onChange={e => updateConfig('page_replacement', e.target.value)}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
              >
                {REPLACEMENT_POLICIES.map(policy => (
                  <option key={policy} value={policy}>
                    {policy}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-primary/20">
            <h3 className="text-lg font-semibold text-primary mb-5">
              Workload Configuration
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="rounded-xl bg-background/70 border border-primary/20 p-5">
                <label className="block text-sm text-gray-400 mb-2">
                  Request Count
                </label>
                <input
                  type="number"
                  value={workload.request_count}
                  onChange={e => updateWorkload('request_count', parseInt(e.target.value))}
                  min="100"
                  max="10000000"
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
                />
              </div>

              <div className="rounded-xl bg-background/70 border border-primary/20 p-5">
                <label className="block text-sm text-gray-400 mb-2">
                  Access Pattern
                </label>
                <select
                  value={workload.pattern}
                  onChange={e => updateWorkload('pattern', e.target.value)}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
                >
                  <option value="sequential">Sequential</option>
                  <option value="random">Random</option>
                  <option value="repetitive">Repetitive</option>
                  <option value="hotspot">Hotspot</option>
                </select>
              </div>

              <div className="rounded-xl bg-background/70 border border-primary/20 p-5">
                <label className="block text-sm text-gray-400 mb-2">
                  Random Seed
                </label>
                <input
                  type="number"
                  value={workload.seed}
                  onChange={e => updateWorkload('seed', parseInt(e.target.value))}
                  min="1"
                  max="1000000"
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunSimulation}
            disabled={isRunning}
            className="mt-7 inline-flex items-center justify-center gap-3 px-7 py-3 rounded-lg bg-gradient-to-r from-primary to-cyan-500 text-white font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
        </section>

        {error && (
          <div className="mt-6 p-5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex gap-3">
            <AlertCircle size={22} className="shrink-0" />
            <div>
              <h3 className="font-semibold">Simulation Error</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <section className="mt-8">
            <div className="flex items-center gap-3 mb-5">
              <Activity size={24} className="text-emerald-400" />
              <h2 className="text-2xl font-bold text-white">
                Simulation Results
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div className="bg-secondary/50 border border-primary/20 rounded-xl p-5">
                <h3 className="text-lg font-semibold text-cyan-400">
                  TLB Statistics
                </h3>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">TLB Hits</span>
                    <span className="text-emerald-400 font-mono">
                      {formatNumber(vmStats.tlb_hits)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">TLB Misses</span>
                    <span className="text-red-400 font-mono">
                      {formatNumber(vmStats.tlb_misses)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">TLB Hit Ratio</span>
                    <span className="text-white font-semibold">
                      {formatRatio(vmStats.tlb_hit_ratio)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Total TLB Accesses</span>
                    <span className="text-white font-mono">
                      {formatNumber((vmStats.tlb_hits || 0) + (vmStats.tlb_misses || 0))}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-secondary/50 border border-primary/20 rounded-xl p-5">
                <h3 className="text-lg font-semibold text-blue-400">
                  Page Statistics
                </h3>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Faults</span>
                    <span className="text-red-400 font-mono">
                      {formatNumber(vmStats.page_faults)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Walks</span>
                    <span className="text-yellow-400 font-mono">
                      {formatNumber(vmStats.page_walks)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Replacements</span>
                    <span className="text-orange-400 font-mono">
                      {formatNumber(vmStats.page_replacements)}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Fault Rate</span>
                    <span className="text-white font-semibold">
                      {vmStats.tlb_hits && vmStats.tlb_misses
                        ? formatRatio(vmStats.page_faults / (vmStats.tlb_hits + vmStats.tlb_misses))
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-secondary/50 border border-primary/20 rounded-xl p-5">
                <h3 className="text-lg font-semibold text-purple-400">
                  Memory Configuration
                </h3>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Size</span>
                    <span className="text-white font-mono">
                      {formatNumber(config.page_size)} KB
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Physical Memory</span>
                    <span className="text-white font-mono">
                      {formatNumber(config.physical_memory_mb)} MB
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Swap Size</span>
                    <span className="text-white font-mono">
                      {formatNumber(config.swap_size_mb)} MB
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">TLB Size</span>
                    <span className="text-white font-mono">
                      {formatNumber(config.tlb_size)} entries
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">TLB Replacement</span>
                    <span className="text-white font-mono">
                      {config.tlb_replacement}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-gray-400">Page Replacement</span>
                    <span className="text-white font-mono">
                      {config.page_replacement}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 bg-secondary/50 border border-primary/20 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-primary mb-5">
                Simulation Summary
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
                <div>
                  <p className="text-sm text-gray-400">Total Cycles</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">
                    {formatNumber(result.summary?.total_cycles)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    Elapsed Time
                  </p>
                  <p className="text-2xl font-bold text-blue-400 mt-1">
                    {result.summary?.elapsed_ms ?? '—'} ms
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-400">Total Fare</p>
                  <p className="text-2xl font-bold text-purple-400 mt-1">
                    ₹{(result.summary?.total_fare || 0).toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-400">Status</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">
                    {result.status || 'Completed'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

      </div>
    </motion.div>
  );
}

export default VirtualMemory;