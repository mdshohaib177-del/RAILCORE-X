import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Activity,
  TrendingUp,
  ExternalLink,
  Download,
  Database,
  Cpu,
  Zap,
  Search,
  ChevronDown,
  ChevronUp,
  Filter,
  X,
  AlertCircle,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

function formatDate(dateString) {
  if (!dateString) return 'Unknown';
  return new Date(dateString).toLocaleString();
}

function formatNumber(num) {
  if (num === null || num === undefined) return '—';
  if (typeof num === 'number') {
    if (num > 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num > 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toLocaleString();
  }
  return num;
}

function StatusBadge({ status }) {
  const colors = {
    completed: 'badge-success',
    failed: 'badge-error',
    running: 'badge-warning',
    queued: 'badge-info',
  };

  return (
    <span className={`badge ${colors[status] || colors.queued}`}>
      {status?.toUpperCase() || 'UNKNOWN'}
    </span>
  );
}

function SimulationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedFilters, setExpandedFilters] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setLoading(true);
    setError('');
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

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this simulation?')) return;
    try {
      await simulationApi.deleteSimulation(id);
      setHistory(history.filter(h => h.id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const filteredHistory = history.filter(item => {
    const matchesSearch = !searchQuery ||
      (item.experiment_name && item.experiment_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.id && item.id.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statuses = ['all', 'completed', 'failed', 'running', 'queued'];

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen pt-20 pb-8 px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
              <Activity size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Simulation History</h1>
              <p className="text-navy-300">Historical simulation runs and their results</p>
            </div>
          </div>
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-2 border-cyan-500 border-t-transparent rounded-full mx-auto" />
            <p className="text-navy-400 mt-4">Loading history...</p>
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
        className="min-h-screen pt-20 pb-8 px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
              <Activity size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Simulation History</h1>
              <p className="text-navy-300">Historical simulation runs and their results</p>
            </div>
          </div>
          <div className="p-5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex gap-3">
            <AlertCircle size={22} className="shrink-0" />
            <div>
              <h3 className="font-semibold">Error</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="min-h-screen pt-20 pb-8 px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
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
              <Activity size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Simulation History</h1>
              <p className="text-navy-300">Historical simulation runs and their results</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Filter size={22} className="text-cyan-400" />
              Filters & Search
            </h2>
            <button
              onClick={() => setExpandedFilters(!expandedFilters)}
              className="btn-ghost"
            >
              {expandedFilters ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedFilters ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-4">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-500" size={20} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search by experiment name or simulation ID..."
                      className="input pl-12"
                    />
                  </div>
                  <div>
                    <label className="label">Status Filter</label>
                    <select
                      value={statusFilter}
                      onChange={e => setStatusFilter(e.target.value)}
                      className="select"
                    >
                      {statuses.map(s => (
                        <option key={s} value={s}>
                          {s === 'all' ? 'All Statuses' : s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {(searchQuery || statusFilter !== 'all') && (
                  <div className="flex items-center gap-2">
                    {searchQuery && (
                      <span className="badge badge-info flex items-center gap-1">
                        Search: {searchQuery}
                        <X size={14} onClick={() => setSearchQuery('')} />
                      </span>
                    )}
                    {statusFilter !== 'all' && (
                      <span className="badge badge-info flex items-center gap-1">
                        Status: {statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
                        <X size={14} onClick={() => setStatusFilter('all')} />
                      </span>
                    )}
                    <button
                      onClick={() => { setSearchQuery(''); setStatusFilter('all'); }}
                      className="btn-ghost ml-auto text-sm"
                    >
                      Clear All
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* History List */}
        {filteredHistory.length === 0 ? (
          <div className="section card-hover text-center py-16">
            <Activity className="w-16 h-16 text-navy-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">
              {history.length === 0 ? 'No simulations yet' : 'No matching simulations'}
            </h3>
            <p className="text-navy-400 mb-6">
              {history.length === 0
                ? 'Run your first simulation to see history here.'
                : 'Try adjusting your filters or search query.'}
            </p>
            {history.length === 0 && (
              <Link
                to="/workload"
                className="btn-primary inline-flex"
              >
                <Play size={18} />
                Run New Simulation
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredHistory.map((item, idx) => (
                <motion.div
                  key={item.id || idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: idx * 0.05 }}
                  className="section card-hover"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-3 mb-3">
                        <h3 className="text-lg font-semibold text-white truncate">
                          {item.experiment_name || `Simulation ${item.id?.slice(0, 8)}`}
                        </h3>
                        <StatusBadge status={item.status} />
                        {item.id && (
                          <span className="font-mono text-xs text-navy-500 bg-navy-900/50 px-2 py-1 rounded">
                            {item.id}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-6 text-sm text-navy-300">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {formatDate(item.completed_at || item.started_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Cpu size={14} />
                          {formatNumber(item.total_cycles)} cycles
                        </span>
                        {item.total_fare && (
                          <span className="flex items-center gap-1">
                            <TrendingUp size={14} className="text-amber-400" />
                            <span className="text-amber-400">₹{formatNumber(item.total_fare)}</span>
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {item.elapsed_ms ? `${item.elapsed_ms}ms` : 'N/A'}
                        </span>
                        {item.workload && (
                          <span className="flex items-center gap-1 text-navy-500">
                            <Database size={14} />
                            Pattern: {item.workload}
                          </span>
                        )}
                        {item.request_count && (
                          <span className="flex items-center gap-1 text-navy-500">
                            <Zap size={14} />
                            {formatNumber(item.request_count)} req
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 lg:ml-4">
                      <Link
                        to={`/analytics/${item.id}`}
                        className="btn-secondary"
                      >
                        <ExternalLink size={16} />
                        Details
                      </Link>
                      <div className="relative group">
                        <button className="btn-ghost p-2">
                          <Download size={18} />
                        </button>
                        <div className="absolute right-0 top-full mt-2 bg-navy-900/95 backdrop-blur-xl border border-navy-700/50 rounded-lg p-2 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 min-w-[140px]">
                          <button
                            onClick={() => handleExport(item.id, 'json')}
                            className="block w-full px-3 py-2 text-sm text-left text-navy-200 hover:bg-navy-800/50 rounded flex items-center gap-2"
                          >
                            <Database size={16} className="text-blue-400" />
                            Export JSON
                          </button>
                          <button
                            onClick={() => handleExport(item.id, 'csv')}
                            className="block w-full px-3 py-2 text-sm text-left text-navy-200 hover:bg-navy-800/50 rounded flex items-center gap-2"
                          >
                            <ExternalLink size={16} className="text-green-400" />
                            Export CSV
                          </button>
                          <div className="border-t border-navy-700/50 my-1" />
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="block w-full px-3 py-2 text-sm text-left text-red-400 hover:bg-red-500/10 rounded flex items-center gap-2"
                          >
                            <AlertCircle size={16} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default SimulationHistory;