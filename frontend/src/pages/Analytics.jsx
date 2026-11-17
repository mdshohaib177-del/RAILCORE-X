import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, ArrowLeftIcon, BarChart3, Cpu, Database, Zap } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend, ScatterChart, Scatter,
  RadialBarChart, RadialBar, ReferenceLine
} from 'recharts';
import simulationApi from '../api/simulation.api';

const COLORS = ['#32B8FF', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6'];

function MetricCard({ title, value, unit, icon: Icon, trend, color = 'primary' }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-secondary/50 rounded-xl border border-primary/20 p-6 hover:border-primary/40 transition-all"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-primary">{value} {unit}</p>
        </div>
        <div className="p-3 bg-primary/20 rounded-lg">
          <Icon className="w-6 h-6 text-primary" />
        </div>
      </div>
      {trend && (
        <div className="text-xs text-gray-400">
          <span className={trend > 0 ? 'text-green-400' : trend < 0 ? 'text-red-400' : 'text-gray-400'}>
            {trend > 0 ? '▲' : trend < 0 ? '▼' : '●'} {Math.abs(trend)}%
          </span>
        </div>
      )}
    </motion.div>
  );
}

function Analytics({ match }) {
  const [id, setId] = useState(match?.params?.id || null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      loadAnalytics(id);
    }
  }, [id]);

  async function loadAnalytics(simId) {
    setLoading(true);
    try {
      const result = await simulationApi.getAnalytics(simId);
      setData(result);
    } catch (err) {
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }

  const simId = id || window.location.hash.replace('#/analytics/', '') || '';

  useEffect(() => {
    const handleHashChange = () => {
      const newId = window.location.hash.replace('#/analytics/', '');
      if (newId && newId !== id) {
        setId(newId);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [id]);

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="p-6 lg:p-8"
      >
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-primary mb-8">Analytics Dashboard</h1>
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-2 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-gray-400 mt-4">Loading analytics...</p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (error || !data) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="p-6 lg:p-8"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center mb-6">
            <Link to="/" className="text-gray-400 hover:text-primary transition-colors">
              <ArrowLeftIcon className="w-5 h-5 inline mr-2" />
              Back to Dashboard
            </Link>
          </div>

          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
            <p className="text-red-400">{error || 'Simulation not found'}</p>
            <Link
              to="/history"
              className="mt-4 inline-block px-4 py-2 bg-primary text-white rounded hover:scale-105 transition-transform"
            >
              View History
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  const l1Data = [
    { name: 'Hits', value: data.cache_analysis?.l1?.hit_ratio || 0 },
    { name: 'Misses', value: data.cache_analysis?.l1?.miss_rate || 0 }
  ];

  const memoryData = [
    { name: 'TLB Hits', value: data.memory_analysis?.tlb_hit_ratio || 0 },
    { name: 'Page Faults', value: data.memory_analysis?.page_fault_rate || 0 }
  ];

  const ioData = [
    { name: 'PIO', value: data.io_analysis?.pio_operations || 0 },
    { name: 'Interrupt', value: data.io_analysis?.interrupt_operations || 0 },
    { name: 'DMA', value: data.io_analysis?.dma_operations || 0 }
  ];

  const performanceData = [
    { name: 'Cycles', value: data.performance_summary?.total_cycles || 0 },
    { name: 'Fares', value: data.performance_summary?.total_fare || 0 }
  ];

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
          <span className="text-gray-400">Analytics</span>
        </div>

        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-primary mb-2">Analytics Dashboard</h1>
          <p className="text-gray-400">
            Simulation: <span className="text-primary font-mono">{data.id}</span>
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {MetricCard('Total Cycles', data.performance_summary?.total_cycles?.toLocaleString() || '0', '', Zap, 0, 'primary')}
          {MetricCard('L1 Hit Ratio', (data.cache_analysis?.l1?.hit_ratio * 100 || 0).toFixed(2) + '%', '', Cache, 0)}
          {MetricCard('TLB Hit Ratio', (data.memory_analysis?.tlb_hit_ratio * 100 || 0).toFixed(2) + '%', '', Database, 0)}
          {MetricCard('Total Fare', '₹' + (data.performance_summary?.total_fare?.toFixed(2) || '0'), '', BarChart3, 0)}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-secondary/50 rounded-xl border border-primary/20 p-6"
          >
            <h2 className="text-xl font-semibold text-primary mb-4">Cache Hierarchy Performance</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={l1Data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis stroke="#888" />
                  <YAxis stroke="#888" />
                  <Tooltip />
                  <Bar dataKey="value" fill="#32B8FF" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="text-center">
                <p className="text-sm text-gray-400">L1</p>
                <p className="font-bold text-primary">{(data.cache_analysis?.l1?.hit_ratio * 100 || 0).toFixed(1)}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-400">L2</p>
                <p className="font-bold text-primary">{(data.cache_analysis?.l2?.hit_ratio * 100 || 0).toFixed(1)}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-400">L3</p>
                <p className="font-bold text-primary">{(data.cache_analysis?.l3?.hit_ratio * 100 || 0).toFixed(1)}%</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-secondary/50 rounded-xl border border-primary/20 p-6"
          >
            <h2 className="text-xl font-semibold text-primary mb-4">Virtual Memory Statistics</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="80%">
                  <RadialBar barKey="value" TangentialArcAngle={0} cornerRadius="50%" fill="#32B8FF" />
                  <RadialBar barKey="value" style={{ fill: COLORS[1] }} />
                  <Tooltip />
                  <Legend />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-secondary/50 rounded-xl border border-primary/20 p-6"
          >
            <h2 className="text-xl font-semibold text-primary mb-4">I/O Operations</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis type="category" dataKey="name" stroke="#888" />
                  <YAxis stroke="#888" />
                  <Tooltip />
                  <Scatter data={ioData} fill="#32B8FF" />
                </ScatterChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-3 gap-4 mt-4 text-center">
                <div>
                  <p className="text-sm text-gray-400">PIO Ops</p>
                  <p className="font-bold text-primary">{data.io_analysis?.pio_operations || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Interrupts</p>
                  <p className="font-bold text-primary">{data.io_analysis?.interrupt_operations || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">DMA</p>
                  <p className="font-bold text-primary">{data.io_analysis?.dma_operations || 0}</p>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-secondary/50 rounded-xl border border-primary/20 p-6"
          >
            <h2 className="text-xl font-semibold text-primary mb-4">Performance Summary</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="name" stroke="#888" />
                  <YAxis stroke="#888" />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#32B8FF" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-secondary/50 rounded-xl border border-primary/20 p-6"
        >
          <h3 className="text-lg font-semibold text-primary mb-4">Detailed Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <h4 className="text-sm text-gray-400 mb-2">Cache Metrics</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Accesses</span>
                  <span className="text-primary font-mono">{data.cache_analysis?.overall_accesses?.toLocaleString() || '0'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">AMAT</span>
                  <span className="text-primary font-mono">{data.cache_analysis?.amat?.toFixed(3) || '0'} cycles</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm text-gray-400 mb-2">Memory Metrics</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Page Faults</span>
                  <span className="text-primary font-mono">{data.memory_analysis?.total_page_faults?.toLocaleString() || '0'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Page Replacements</span>
                  <span className="text-primary font-mono">{data.memory_analysis?.page_replacements?.toLocaleString() || '0'}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm text-gray-400 mb-2">I/O Metrics</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Data Transferred</span>
                  <span className="text-primary font-mono">{(data.io_analysis?.total_data_transferred || 0) / 1024} KB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">CPU Utilization</span>
                  <span className="text-primary font-mono">{(data.io_analysis?.cpu_utilization * 100 || 0).toFixed(2)}%</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Analytics;