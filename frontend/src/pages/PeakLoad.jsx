import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';
import simulationApi from '../api/simulation.api';

function PeakLoad() {
  const [config, setConfig] = useState({
    request_count: 1000,
    pattern: 'hotspot',
    seed: 42
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    setResult(null);

    try {
      const data = await simulationApi.runSimulation({
        workload: config
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="p-6 lg:p-8"
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center mb-6">
          <Link to="/" className="text-primary hover:text-cyan-400 transition-colors">
            <ArrowLeftIcon className="w-5 h-5 inline mr-2" />
            Back to Dashboard
          </Link>
        </div>

        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-primary mb-2">Peak Load Simulator</h1>
          <p className="text-gray-400">Simulate railway booking traffic patterns</p>
        </motion.div>

        <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
          <h2 className="text-xl font-semibold text-primary mb-4">Workload Configuration</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Request Count (100 - 10000)
              </label>
              <input
                type="range"
                min="100"
                max="10000"
                value={config.request_count}
                onChange={(e) => setConfig({...config, request_count: parseInt(e.target.value)})}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-400 mt-1">
                <span>100 requests</span>
                <span>{config.request_count} requests</span>
                <span>10000 requests</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Access Pattern
              </label>
              <select
                value={config.pattern}
                onChange={(e) => setConfig({...config, pattern: e.target.value})}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
              >
                <option value="sequential">Sequential (train numbers 1-9999)</option>
                <option value="random">Random access across all routes</option>
                <option value="repetitive">Repeated requests for popular trains</option>
                <option value="hotspot">Skewed distribution (popular routes dominant)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Random Seed (Reproducer)
              </label>
              <input
                type="number"
                value={config.seed}
                onChange={(e) => setConfig({...config, seed: parseInt(e.target.value)})}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                min="1"
                max="10000"
              />
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            disabled={running}
            onClick={handleRun}
            className="mt-6 px-6 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-lg font-semibold hover:scale-105 transition-transform disabled:opacity-50"
          >
            {running ? 'Running...' : 'Start Simulation'}
          </motion.button>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 bg-red-500/10 border border-red-500/20 rounded-xl p-6"
          >
            <p className="text-red-400">{error}</p>
          </motion.div>
        )}

        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 bg-green-500/10 border border-green-500/20 rounded-xl p-6"
          >
            <h3 className="text-lg font-semibold text-green-400 mb-4">Simulation Completed</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-400">Total Cycles</p>
                <p className="text-xl font-bold text-primary">{result.summary?.total_cycles || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Fare</p>
                <p className="text-xl font-bold text-primary">₹{result.summary?.total_fare || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">L1 Hit Ratio</p>
                <p className="text-xl font-bold text-primary">{(result.cache_stats?.l1?.hit_ratio * 100 || 0).toFixed(1)}%</p>
              </div>
            </div>
            <Link
              to={`/analytics/${result.simulation_id}`}
              className="mt-4 inline-block px-4 py-2 bg-primary text-white rounded hover:scale-105 transition-transform"
            >
              View Analytics
            </Link>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export default PeakLoad;