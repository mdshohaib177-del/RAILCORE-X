
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  Cpu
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
  { key: 'l1', name: 'L1 Cache', color: 'text-cyan-400' },
  { key: 'l2', name: 'L2 Cache', color: 'text-blue-400' },
  { key: 'l3', name: 'L3 Cache', color: 'text-purple-400' }
];

function formatRatio(value) {
  if (value === undefined || value === null || value === '') {
    return '—';
  }

  const number = Number(value);
  if (!Number.isFinite(number)) return '—';

  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
}

function CacheLab() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const updateConfig = (key, value) => {
    setConfig(previous => ({
      ...previous,
      [key]: value
    }));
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

  const cacheStats = result?.cache_stats || {};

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
            <Cpu size={30} className="text-cyan-400" />
            <h1 className="text-3xl font-bold text-primary">
              Cache Lab
            </h1>
          </div>
          <p className="text-gray-400">
            Configure and evaluate the L1, L2 and L3 cache hierarchy.
          </p>
        </div>

        <section className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
          <h2 className="text-xl font-semibold text-primary mb-6">
            Cache Configuration
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CACHE_LEVELS.map(level => (
              <div
                key={level.key}
                className="rounded-xl bg-background/70 border border-primary/20 p-5"
              >
                <h3 className={`text-lg font-semibold mb-5 ${level.color}`}>
                  {level.name}
                </h3>

                <label className="block text-sm text-gray-400 mb-2">
                  Size (KB)
                </label>
                <input
                  type="number"
                  min={level.key === 'l1' ? 1 : level.key === 'l2' ? 16 : 1024}
                  value={config[`${level.key}_size`] / 1024}
                  onChange={e =>
                    updateConfig(
                      `${level.key}_size`,
                      Number(e.target.value) * 1024
                    )
                  }
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary mb-5 focus:outline-none focus:border-cyan-400"
                />

                <label className="block text-sm text-gray-400 mb-2">
                  Associativity
                </label>
                <select
                  value={config[`${level.key}_associativity`]}
                  onChange={e =>
                    updateConfig(
                      `${level.key}_associativity`,
                      Number(e.target.value)
                    )
                  }
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary mb-5"
                >
                  {[1, 2, 4, 8, 16, 32].map(value => (
                    <option key={value} value={value}>
                      {value}-way
                    </option>
                  ))}
                </select>

                <label className="block text-sm text-gray-400 mb-2">
                  Replacement Policy
                </label>
                <select
                  value={config[`${level.key}_replacement`]}
                  onChange={e =>
                    updateConfig(`${level.key}_replacement`, e.target.value)
                  }
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-3 text-primary"
                >
                  <option value="LRU">LRU</option>
                  <option value="FIFO">FIFO</option>
                </select>
              </div>
            ))}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {CACHE_LEVELS.map(level => {
                const stats = cacheStats[level.key] || {};

                return (
                  <div
                    key={level.key}
                    className="bg-secondary/50 border border-primary/20 rounded-xl p-5"
                  >
                    <h3 className={`text-lg font-semibold ${level.color}`}>
                      {level.name}
                    </h3>

                    <div className="mt-5 space-y-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Accesses</span>
                        <span className="text-white">
                          {stats.accesses ?? '—'}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-gray-400">Hits</span>
                        <span className="text-emerald-400">
                          {stats.hits ?? '—'}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-gray-400">Misses</span>
                        <span className="text-red-400">
                          {stats.misses ?? '—'}
                        </span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-gray-400">Hit Ratio</span>
                        <span className="text-white font-semibold">
                          {formatRatio(stats.hit_ratio)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 bg-secondary/50 border border-primary/20 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-primary mb-5">
                Simulation Summary
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <p className="text-sm text-gray-400">Total Cycles</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">
                    {result.summary?.total_cycles ?? '—'}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    Average Memory Access Time
                  </p>
                  <p className="text-2xl font-bold text-blue-400 mt-1">
                    {cacheStats.amat ?? '—'}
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

export default CacheLab;
