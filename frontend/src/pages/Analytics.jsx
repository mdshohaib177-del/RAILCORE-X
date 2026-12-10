import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Cpu,
  Database,
  Zap,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertCircle,
  Search,
  Download,
  ExternalLink,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend, ScatterChart, Scatter,
  RadialBarChart, RadialBar, ReferenceLine
} from 'recharts';
import simulationApi from '../api/simulation.api';

const COLORS = ['#32B8FF', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6'];
const CHART_COLORS = ['#32B8FF', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6', '#EC4899', '#6366F1'];

function formatNumber(num) {
  if (num === null || num === undefined) return '—';
  if (typeof num === 'number') {
    if (num > 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num > 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toLocaleString();
  }
  return num;
}

function formatRatio(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
}

function formatCycles(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${number.toFixed(3)} cycles`;
}

function MetricCard({ title, value, unit, icon: Icon, color = 'cyan', trend = 0 }) {
  const colorClasses = {
    cyan: 'text-cyan-400 bg-cyan-500/20 border-cyan-500/30',
    blue: 'text-blue-400 bg-blue-500/20 border-blue-500/30',
    emerald: 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30',
    purple: 'text-purple-400 bg-purple-500/20 border-purple-500/30',
    amber: 'text-amber-400 bg-amber-500/20 border-amber-500/30',
    red: 'text-red-400 bg-red-500/20 border-red-500/30',
    orange: 'text-orange-400 bg-orange-500/20 border-orange-500/30',
    pink: 'text-pink-400 bg-pink-500/20 border-pink-500/30',
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="section card-hover"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm text-navy-400">{title}</p>
          <p className="text-2xl font-bold text-white">{value} {unit}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color] || colorClasses.cyan}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {trend !== 0 && (
        <div className="text-xs">
          <span className={trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-navy-400'}>
            {trend > 0 ? '▲' : trend < 0 ? '▼' : '●'} {Math.abs(trend)}%
          </span>
        </div>
      )}
    </motion.div>
  );
}

function ChartCard({ title, icon: Icon, iconColor = 'cyan', children, className = '' }) {
  const iconColors = {
    cyan: 'text-cyan-400 bg-cyan-500/20',
    blue: 'text-blue-400 bg-blue-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/20',
    purple: 'text-purple-400 bg-purple-500/20',
    amber: 'text-amber-400 bg-amber-500/20',
    orange: 'text-orange-400 bg-orange-500/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`section card-hover ${className}`}
    >
      <div className="flex items-center gap-2 mb-6">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconColors[iconColor] || iconColors.cyan}`}>
          <Icon size={22} />
        </div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>
      {children}
    </motion.div>
  );
}

function Analytics({ match }) {
  const [id, setId] = useState(match?.params?.id || null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedDetails, setExpandedDetails] = useState(false);

  useEffect(() => {
    if (id) {
      loadAnalytics(id);
    }
  }, [id]);

  async function loadAnalytics(simId) {
    setLoading(true);
    setError('');
    try {
      const result = await simulationApi.getAnalytics(simId);
      setData(result);
    } catch (err) {
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }

  const simId = id || '';

  // Remove hashchange listener - rely on route params instead
  // React Router provides id via /analytics/:id path parameter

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
              <BarChart3 size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Analytics Dashboard</h1>
              <p className="text-navy-300">Detailed simulation analytics and visualizations</p>
            </div>
          </div>
          <div className="text-center py-12">
            <div className="animate-spin w-12 h-12 border-2 border-cyan-500 border-t-transparent rounded-full mx-auto" />
            <p className="text-navy-400 mt-4">Loading analytics...</p>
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
        className="min-h-screen pt-20 pb-8 px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
              <BarChart3 size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Analytics Dashboard</h1>
              <p className="text-navy-300">Detailed simulation analytics and visualizations</p>
            </div>
          </div>
          <div className="p-5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex gap-3">
            <AlertCircle size={22} className="shrink-0" />
            <div>
              <h3 className="font-semibold">Error</h3>
              <p className="text-sm mt-1">{error || 'Simulation not found'}</p>
            </div>
          </div>
          <div className="text-center mt-6">
            <Link to="/history" className="btn-secondary inline-flex">
              <ExternalLink size={16} />
              View History
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  const cache = data.cache_analysis || {};
  const memory = data.memory_analysis || {};
  const io = data.io_analysis || {};
  const perf = data.performance_summary || {};

  const l1Data = [
    { name: 'Hits', value: cache.l1?.hit_ratio || 0 },
    { name: 'Misses', value: cache.l1?.miss_rate || 0 }
  ];

  const cacheHierarchyData = [
    { name: 'L1', hits: (cache.l1?.hit_ratio || 0) * 100, misses: (cache.l1?.miss_rate || 0) * 100 },
    { name: 'L2', hits: (cache.l2?.hit_ratio || 0) * 100, misses: (cache.l2?.miss_rate || 0) * 100 },
    { name: 'L3', hits: (cache.l3?.hit_ratio || 0) * 100, misses: (cache.l3?.miss_rate || 0) * 100 },
  ];

  const memoryData = [
    { name: 'TLB Hits', value: (memory.tlb_hit_ratio || 0) * 100 },
    { name: 'Page Faults', value: (memory.page_fault_rate || 0) * 100 }
  ];

  const ioData = [
    { name: 'PIO', value: io.pio_operations || 0, color: CHART_COLORS[3] },
    { name: 'Interrupt', value: io.interrupt_operations || 0, color: CHART_COLORS[2] },
    { name: 'DMA', value: io.dma_operations || 0, color: CHART_COLORS[1] }
  ];

  const performanceData = [
    { name: 'Cycles', value: perf.total_cycles || 0 },
    { name: 'Fares', value: perf.total_fare || 0 }
  ];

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
              <BarChart3 size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Analytics Dashboard</h1>
              <p className="text-navy-300">
                Simulation: <span className="font-mono text-cyan-400">{data.id}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <MetricCard
            title="Total Cycles"
            value={formatNumber(perf.total_cycles || 0)}
            unit=""
            icon={Zap}
            color="cyan"
          />
          <MetricCard
            title="L1 Hit Ratio"
            value={formatRatio(cache.l1?.hit_ratio)}
            unit=""
            icon={Cpu}
            color="blue"
          />
          <MetricCard
            title="TLB Hit Ratio"
            value={formatRatio(memory.tlb_hit_ratio)}
            unit=""
            icon={Database}
            color="purple"
          />
          <MetricCard
            title="Total Fare"
            value={`₹${Number(perf.total_fare || 0).toFixed(2)}`}
            unit=""
            icon={TrendingUp}
            color="amber"
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
          {/* Cache Hierarchy */}
          <ChartCard
            title="Cache Hierarchy Performance"
            icon={Cpu}
            iconColor="cyan"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cacheHierarchyData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a3354" vertical={false} />
                  <XAxis
                    type="number"
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12 }}
                    tickFormatter={v => `${v}%`}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12, fontWeight: 600 }}
                    width={50}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1629',
                      border: '1px solid #1a3354',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                    }}
                    labelStyle={{ color: '#e2e8f0' }}
                  />
                  <Legend
                    iconType="square"
                    wrapperStyle={{ paddingTop: 10 }}
                    formatter={(value) => [
                      value === 'hits' ? 'Hits' : 'Misses',
                      value === 'hits' ? '#10B981' : '#EF4444'
                    ]}
                  />
                  <Bar dataKey="hits" fill="#10B981" radius={[4, 0, 0, 4]} />
                  <Bar dataKey="misses" fill="#EF4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-navy-700/50">
              <div className="text-center">
                <p className="text-sm text-navy-400">L1 Cache</p>
                <p className="font-bold text-cyan-400">{formatRatio(cache.l1?.hit_ratio)}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-navy-400">L2 Cache</p>
                <p className="font-bold text-blue-400">{formatRatio(cache.l2?.hit_ratio)}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-navy-400">L3 Cache</p>
                <p className="font-bold text-purple-400">{formatRatio(cache.l3?.hit_ratio)}</p>
              </div>
            </div>
          </ChartCard>

          {/* Virtual Memory */}
          <ChartCard
            title="Virtual Memory Statistics"
            icon={Database}
            iconColor="purple"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={memoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    labelLine={false}
                  >
                    {memoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1629',
                      border: '1px solid #1a3354',
                      borderRadius: '12px',
                    }}
                    formatter={(value) => [value.toFixed(2) + '%', 'Percentage']}
                  />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    iconType="square"
                    wrapperStyle={{ paddingRight: 20 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-navy-700/50">
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-emerald-500/30">
                <p className="text-sm text-navy-400">TLB Hits</p>
                <p className="font-bold text-emerald-400">{formatRatio(memory.tlb_hit_ratio)}</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-red-500/30">
                <p className="text-sm text-navy-400">Page Faults</p>
                <p className="font-bold text-red-400">{formatRatio(memory.page_fault_rate)}</p>
              </div>
            </div>
          </ChartCard>

          {/* I/O Operations */}
          <ChartCard
            title="I/O Operations Distribution"
            icon={Zap}
            iconColor="orange"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ioData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a3354" vertical={false} />
                  <XAxis
                    type="number"
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12 }}
                    tickFormatter={v => formatNumber(v)}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12, fontWeight: 600 }}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1629',
                      border: '1px solid #1a3354',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                    }}
                    labelStyle={{ color: '#e2e8f0' }}
                    formatter={(value) => [formatNumber(value), 'Operations']}
                  />
                  <Bar dataKey="value" radius={[4, 4, 4, 4]}>
                    {ioData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-navy-700/50">
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-amber-500/30">
                <p className="text-sm text-navy-400">PIO Ops</p>
                <p className="font-bold text-amber-400">{formatNumber(io.pio_operations)}</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-purple-500/30">
                <p className="text-sm text-navy-400">Interrupts</p>
                <p className="font-bold text-purple-400">{formatNumber(io.interrupt_operations)}</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-emerald-500/30">
                <p className="text-sm text-navy-400">DMA Ops</p>
                <p className="font-bold text-emerald-400">{formatNumber(io.dma_operations)}</p>
              </div>
            </div>
          </ChartCard>

          {/* Performance Summary */}
          <ChartCard
            title="Performance Summary"
            icon={TrendingUp}
            iconColor="emerald"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a3354" />
                  <XAxis
                    dataKey="name"
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    stroke="#5a9bd8"
                    tick={{ fill: '#8bc5e8', fontSize: 12 }}
                    tickFormatter={v => formatNumber(v)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1629',
                      border: '1px solid #1a3354',
                      borderRadius: '12px',
                      boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                    }}
                    labelStyle={{ color: '#e2e8f0' }}
                    formatter={(value, name) => [formatNumber(value), name]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#32B8FF"
                    strokeWidth={3}
                    dot={{ r: 6, strokeWidth: 2, fill: '#32B8FF' }}
                    activeDot={{ r: 8, strokeWidth: 3 }}
                  />
                  <ReferenceLine y={perf.total_cycles || 0} stroke="#10B981" strokeDasharray="5 5" label={{ value: 'Cycles', position: 'left', fill: '#10B981', fontSize: 12 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-navy-700/50">
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-cyan-500/30">
                <p className="text-sm text-navy-400">Total Cycles</p>
                <p className="font-bold text-cyan-400">{formatNumber(perf.total_cycles)}</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-navy-900/50 border border-amber-500/30">
                <p className="text-sm text-navy-400">Total Fare</p>
                <p className="font-bold text-amber-400">₹{Number(perf.total_fare || 0).toFixed(2)}</p>
              </div>
            </div>
          </ChartCard>
        </div>

        {/* Detailed Statistics - Collapsible */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Search size={22} className="text-blue-400" />
              Detailed Statistics
            </h2>
            <button
              onClick={() => setExpandedDetails(!expandedDetails)}
              className="btn-ghost"
            >
              {expandedDetails ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedDetails ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedDetails && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Cache Metrics */}
                  <div className="rounded-xl bg-navy-900/50 border border-cyan-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                        <Cpu size={18} className="text-cyan-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-cyan-400">Cache Metrics</h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between"><span className="text-navy-300">Overall Accesses</span><span className="font-mono text-white">{formatNumber(cache.overall_accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">AMAT</span><span className="font-mono text-cyan-400">{formatCycles(cache.amat)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L1 Accesses</span><span className="font-mono text-white">{formatNumber(cache.l1?.accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L1 Hits</span><span className="font-mono text-emerald-400">{formatNumber(cache.l1?.hits)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L1 Misses</span><span className="font-mono text-red-400">{formatNumber(cache.l1?.misses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L2 Accesses</span><span className="font-mono text-white">{formatNumber(cache.l2?.accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L2 Hits</span><span className="font-mono text-emerald-400">{formatNumber(cache.l2?.hits)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L3 Accesses</span><span className="font-mono text-white">{formatNumber(cache.l3?.accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">L3 Hits</span><span className="font-mono text-emerald-400">{formatNumber(cache.l3?.hits)}</span></div>
                    </div>
                  </div>

                  {/* Memory Metrics */}
                  <div className="rounded-xl bg-navy-900/50 border border-purple-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Database size={18} className="text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-purple-400">Memory Metrics</h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between"><span className="text-navy-300">Total Accesses</span><span className="font-mono text-white">{formatNumber(memory.total_accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Page Faults</span><span className="font-mono text-red-400">{formatNumber(memory.total_page_faults)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Page Replacements</span><span className="font-mono text-yellow-400">{formatNumber(memory.page_replacements)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">TLB Accesses</span><span className="font-mono text-white">{formatNumber(memory.tlb_accesses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">TLB Hits</span><span className="font-mono text-emerald-400">{formatNumber(memory.tlb_hits)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">TLB Misses</span><span className="font-mono text-amber-400">{formatNumber(memory.tlb_misses)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Avg Memory Access Time</span><span className="font-mono text-cyan-400">{formatCycles(memory.avg_memory_access_time)}</span></div>
                    </div>
                  </div>

                  {/* I/O Metrics */}
                  <div className="rounded-xl bg-navy-900/50 border border-orange-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center">
                        <Zap size={18} className="text-orange-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-orange-400">I/O Metrics</h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between"><span className="text-navy-300">PIO Operations</span><span className="font-mono text-white">{formatNumber(io.pio_operations)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Interrupt Operations</span><span className="font-mono text-white">{formatNumber(io.interrupt_operations)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">DMA Operations</span><span className="font-mono text-white">{formatNumber(io.dma_operations)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Data Transferred</span><span className="font-mono text-cyan-400">{formatNumber((io.total_data_transferred || 0) / 1024)} KB</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">CPU Utilization</span><span className="font-mono text-emerald-400">{formatRatio(io.cpu_utilization)}</span></div>
                      <div className="flex justify-between"><span className="text-navy-300">Best Method</span><span className="font-mono text-emerald-400 font-semibold">{io.comparison?.best_method || '—'}</span></div>
                      <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">PIO Speedup</span><span className="font-mono text-blue-400">{formatNumber(io.comparison?.pio_vs_dma_speedup)}x</span></div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4">
          <Link to="/history" className="btn-secondary">
            <ExternalLink size={16} />
            Back to History
          </Link>
          <Link to="/workload" className="btn-primary">
            <RefreshCw size={16} />
            Run New Simulation
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default Analytics;