import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, Calendar, Clock, Activity, TrendingUp, ExternalLink } from 'lucide-react';
import simulationApi from '../api/simulation.api';

function formatDate(dateString) {
  if (!dateString) return 'Unknown';
  return new Date(dateString).toLocaleString();
}

function formatNumber(num) {
  if (num === null || num === undefined) return 'N/A';
  if (typeof num === 'number') {
    if (num > 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num > 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toLocaleString();
  }
  return num;
}

function StatusBadge({ status }) {
  const colors = {
    completed: 'bg-green-500/20 text-green-400',
    failed: 'bg-red-500/20 text-red-400',
    running: 'bg-yellow-500/20 text-yellow-400',
    queued: 'bg-blue-500/20 text-blue-400'
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || colors.queued}`}>
      {status?.toUpperCase() || 'UNKNOWN'}
    </span>
  );
}

function SimulationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setLoading(true);
    try {
      const data = await simulationApi.getHistory();
      setHistory(data);
    } catch (err) {
      setError('Failed to load history');
    } finally {
      setLoading(false);
    }
  }

  const handleExport = async (id, format) => {
    try {
      const data = format === 'json'
        ? await simulationApi.exportJson(id)
        : await simulationApi.exportCsv(id);

      const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)],
        format === 'json' ? { type: 'application/json' } : { type: 'text/csv' }
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `railcore_${id}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="p-6 lg:p-8"
      >
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-primary mb-8">Simulation History</h1>
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-2 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-gray-400 mt-4">Loading history...</p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="p-6 lg:p-8"
      >
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-primary mb-8">Simulation History</h1>
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
            <p className="text-red-400">{error}</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="p-6 lg:p-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center mb-6">
          <Link to="/" className="text-gray-400 hover:text-primary transition-colors">
            <ArrowLeftIcon className="w-5 h-5 inline mr-2" />
            Dashboard
          </Link>
          <span className="mx-2 text-gray-600">/</span>
          <span className="text-gray-400">Simulation History</span>
        </div>

        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-primary mb-2">Simulation History</h1>
          <p className="text-gray-400">Historical simulation runs and their results</p>
        </motion.div>

        {history.length === 0 ? (
          <div className="bg-secondary/50 rounded-xl border border-primary/20 p-12 text-center">
            <Activity className="w-16 h-16 text-primary/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-primary mb-2">No simulations yet</h3>
            <p className="text-gray-400 mb-4">Run your first simulation to see history here.</p>
            <Link
              to="/workload"
              className="inline-block px-6 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-lg font-semibold hover:scale-105 transition-transform"
            >
              Run New Simulation
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item, idx) => (
              <motion.div
                key={item.id || idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-secondary/50 rounded-xl border border-primary/20 p-6 hover:border-primary/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-primary">{item.experiment_name || `Simulation ${item.id?.slice(0, 8)}`}</h3>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="flex items-center gap-6 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(item.completed_at || item.started_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-4 h-4" />
                        {formatNumber(item.total_cycles)} cycles
                      </span>
                      {item.total_fare && (
                        <span className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" />
                          ₹{formatNumber(item.total_fare)} fare
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {item.elapsed_ms ? `${item.elapsed_ms}ms` : 'N/A'}
                      </span>
                    </div>
                    {item.workload && (
                      <div className="text-xs text-gray-500 mt-1">
                        Pattern: {item.workload} | Request Count: {item.request_count || 'N/A'}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/analytics/${item.id || idx}`}
                      className="px-3 py-1 text-sm bg-primary/20 text-primary rounded hover:bg-primary/30 transition-colors"
                    >
                      View Details
                    </Link>
                    <div className="relative group">
                      <button className="px-3 py-1 text-sm bg-secondary/40 text-gray-300 rounded hover:bg-secondary/60 transition-colors">
                        Export
                      </button>
                      <div className="absolute right-0 top-12 bg-secondary/80 rounded-lg p-2 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                        <button
                          onClick={() => handleExport(item.id || idx, 'json')}
                          className="block w-full px-3 py-1 text-sm text-left hover:bg-primary/20 rounded"
                        >
                          Export JSON
                        </button>
                        <button
                          onClick={() => handleExport(item.id || idx, 'csv')}
                          className="block w-full px-3 py-1 text-sm text-left hover:bg-primary/20 rounded"
                        >
                          Export CSV
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default SimulationHistory;