import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  Server,
  Zap,
  Cpu,
  HardDrive,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

const INITIAL_CONFIG = {
  dma_enabled: true,
  interrupt_latency_cycles: 4,
  dma_bandwidth_bytes: 1000000000,
  programmed_io_cycles_per_byte: 1,
  device_latency_cycles: 10,
  interrupt_vector_base: 128
};

const PIO_CONFIGS = [
  { key: 'polling_interval_cycles', name: 'Polling Interval', unit: 'cycles', default: 1, min: 1, max: 1000 },
  { key: 'polling_cost_cycles', name: 'Polling Cost', unit: 'cycles', default: 1, min: 1, max: 1000 },
  { key: 'transfer_cost_per_byte', name: 'Transfer Cost/Byte', unit: 'cycles', default: 1, min: 1, max: 1000 }
];

const INTERRUPT_CONFIGS = [
  { key: 'interrupt_handling_cycles', name: 'Interrupt Handling', unit: 'cycles', default: 10, min: 1, max: 1000 },
  { key: 'context_switch_cycles', name: 'Context Switch', unit: 'cycles', default: 20, min: 1, max: 1000 }
];

const DMA_CONFIGS = [
  { key: 'dma_setup_cycles', name: 'DMA Setup', unit: 'cycles', default: 10, min: 1, max: 1000 },
  { key: 'bandwidth_bytes_per_cycle', name: 'Bandwidth', unit: 'bytes/cycle', default: 8, min: 1, max: 10000 },
  { key: 'completion_interrupt_cycles', name: 'Completion Interrupt', unit: 'cycles', default: 15, min: 1, max: 1000 }
];

const RAILWAY_WORKLOADS = [
  { name: 'Ticket Booking', data_size_bytes: 256, device_latency_cycles: 5, request_count: 1, description: 'Small frequent bookings' },
  { name: 'Payment Gateway', data_size_bytes: 1024, device_latency_cycles: 8, request_count: 1, description: 'Secure payment processing' },
  { name: 'Reservation Read', data_size_bytes: 4096, device_latency_cycles: 15, request_count: 1, description: 'Reading reservation data' },
  { name: 'Passenger Record', data_size_bytes: 512, device_latency_cycles: 6, request_count: 1, description: 'Passenger data access' },
  { name: 'Bulk Transfer', data_size_bytes: 65536, device_latency_cycles: 100, request_count: 10, description: 'Large batch operations' }
];

const DEVICE_LATENCY_OPTIONS = [1, 2, 5, 10, 15, 20, 50, 100, 200, 500, 1000];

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

function formatSpeedup(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${number.toFixed(2)}x`;
}

function formatThroughput(value) {
  if (value === undefined || value === null || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return `${number.toFixed(4)} bytes/cycle`;
}

function formatCycles(value) {
  if (value === undefined || value === null || value === '') return '—';
  return formatNumber(value);
}

function IOInterface() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [pioConfig, setPioConfig] = useState({
    polling_interval_cycles: 1,
    polling_cost_cycles: 1,
    transfer_cost_per_byte: 1
  });
  const [interruptConfig, setInterruptConfig] = useState({
    interrupt_handling_cycles: 10,
    context_switch_cycles: 20
  });
  const [dmaConfig, setDmaConfig] = useState({
    dma_setup_cycles: 10,
    bandwidth_bytes_per_cycle: 8,
    completion_interrupt_cycles: 15
  });
  const [workload, setWorkload] = useState({
    data_size_bytes: 4096,
    device_latency_cycles: 10,
    request_count: 1,
    selected_workload: 'custom'
  });
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [expandedWorkloads, setExpandedWorkloads] = useState(false);
  const [configExpanded, setConfigExpanded] = useState(true);

  const updateConfig = (key, value) => {
    setConfig(previous => ({ ...previous, [key]: value }));
  };

  const updatePioConfig = (key, value) => {
    setPioConfig(previous => ({ ...previous, [key]: value }));
  };

  const updateInterruptConfig = (key, value) => {
    setInterruptConfig(previous => ({ ...previous, [key]: value }));
  };

  const updateDmaConfig = (key, value) => {
    setDmaConfig(previous => ({ ...previous, [key]: value }));
  };

  const updateWorkload = (key, value) => {
    setWorkload(previous => ({ ...previous, [key]: value }));
  };

  const handleWorkloadSelect = (wl) => {
    setWorkload(previous => ({
      ...previous,
      data_size_bytes: wl.data_size_bytes,
      device_latency_cycles: wl.device_latency_cycles,
      request_count: wl.request_count,
      selected_workload: wl.name
    }));
  };

  const handleRunSimulation = async () => {
    setIsRunning(true);
    setError('');
    setResult(null);

    const payload = {
      io: {
        dma_enabled: config.dma_enabled,
        interrupt_latency_cycles: Number(config.interrupt_latency_cycles),
        dma_bandwidth_bytes: Number(config.dma_bandwidth_bytes),
        programmed_io_cycles_per_byte: Number(config.programmed_io_cycles_per_byte),
        device_latency_cycles: Number(config.device_latency_cycles),
        interrupt_vector_base: Number(config.interrupt_vector_base)
      },
      memory: {
        page_size: 4096,
        physical_memory_mb: 4096,
        swap_size_mb: 2048,
        tlb_size: 64,
        tlb_replacement: 'LRU',
        page_replacement: 'LRU'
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
      workload: {
        request_count: Number(workload.request_count),
        pattern: 'sequential',
        seed: 42,
        fare_base: 150.0,
        tax_rate: 0.18,
        reservation_charge: 25.0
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

  const ioStats = result?.io_stats || {};
  const pio = ioStats.pio || {};
  const interrupt = ioStats.interrupt || {};
  const dma = ioStats.dma || {};
  const comparison = ioStats.comparison || {};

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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Server size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">I/O Interface</h1>
              <p className="text-navy-300">Configure and compare Programmed I/O, Interrupt-Driven I/O, and DMA for railway ticketing workloads</p>
            </div>
          </div>
        </div>

        {/* Configuration Section */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Server size={22} className="text-purple-400" />
              I/O Configuration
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                  {/* Programmed I/O */}
                  <div className="rounded-xl bg-navy-900/50 border border-orange-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                        <Cpu size={20} className="text-orange-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Programmed I/O</h3>
                    </div>
                    {PIO_CONFIGS.map(pioConfigItem => (
                      <div key={pioConfigItem.key} className="mb-4">
                        <label className="label">{pioConfigItem.name} ({pioConfigItem.unit})</label>
                        <input
                          type="number"
                          value={pioConfig[pioConfigItem.key]}
                          onChange={e => updatePioConfig(pioConfigItem.key, parseInt(e.target.value))}
                          min={pioConfigItem.min}
                          max={pioConfigItem.max}
                          className="input"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Interrupt-Driven I/O */}
                  <div className="rounded-xl bg-navy-900/50 border border-yellow-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                        <Zap size={20} className="text-yellow-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Interrupt-Driven I/O</h3>
                    </div>
                    {INTERRUPT_CONFIGS.map(intConfigItem => (
                      <div key={intConfigItem.key} className="mb-4">
                        <label className="label">{intConfigItem.name} ({intConfigItem.unit})</label>
                        <input
                          type="number"
                          value={interruptConfig[intConfigItem.key]}
                          onChange={e => updateInterruptConfig(intConfigItem.key, parseInt(e.target.value))}
                          min={intConfigItem.min}
                          max={intConfigItem.max}
                          className="input"
                        />
                      </div>
                    ))}
                  </div>

                  {/* DMA */}
                  <div className="rounded-xl bg-navy-900/50 border border-green-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                        <HardDrive size={20} className="text-green-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">DMA</h3>
                    </div>
                    {DMA_CONFIGS.map(dmaConfigItem => (
                      <div key={dmaConfigItem.key} className="mb-4">
                        <label className="label">{dmaConfigItem.name} ({dmaConfigItem.unit})</label>
                        <input
                          type="number"
                          value={dmaConfig[dmaConfigItem.key]}
                          onChange={e => updateDmaConfig(dmaConfigItem.key, parseInt(e.target.value))}
                          min={dmaConfigItem.min}
                          max={dmaConfigItem.max}
                          className="input"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                  {/* Device & Global Settings */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <h3 className="section-title mb-4">Device & Global Settings</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="label">Device Latency (cycles)</label>
                        <select
                          value={config.device_latency_cycles}
                          onChange={e => updateConfig('device_latency_cycles', parseInt(e.target.value))}
                          className="select"
                        >
                          {DEVICE_LATENCY_OPTIONS.map(opt => (
                            <option key={opt} value={opt}>{opt} cycles</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label">Interrupt Latency (cycles)</label>
                        <input
                          type="number"
                          value={config.interrupt_latency_cycles}
                          onChange={e => updateConfig('interrupt_latency_cycles', parseInt(e.target.value))}
                          min="1"
                          max="10000"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">DMA Bandwidth (bytes/cycle)</label>
                        <input
                          type="number"
                          value={config.dma_bandwidth_bytes}
                          onChange={e => updateConfig('dma_bandwidth_bytes', parseInt(e.target.value))}
                          min="1"
                          max="10000000000"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">PIO Cycles/Byte</label>
                        <input
                          type="number"
                          value={config.programmed_io_cycles_per_byte}
                          onChange={e => updateConfig('programmed_io_cycles_per_byte', parseInt(e.target.value))}
                          min="1"
                          max="1000"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="label">Interrupt Vector Base</label>
                        <input
                          type="number"
                          value={config.interrupt_vector_base}
                          onChange={e => updateConfig('interrupt_vector_base', parseInt(e.target.value))}
                          min="0"
                          max="65535"
                          className="input"
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-navy-700/50">
                        <input
                          type="checkbox"
                          id="dma_enabled"
                          checked={config.dma_enabled}
                          onChange={e => updateConfig('dma_enabled', e.target.checked)}
                          className="w-5 h-5 text-cyan-500 border-navy-600 rounded focus:ring-cyan-500 bg-navy-900"
                        />
                        <label htmlFor="dma_enabled" className="text-navy-200">Enable DMA</label>
                      </div>
                    </div>
                  </div>

                  {/* Railway Workloads */}
                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5 md:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="section-title mb-0">Railway Workloads</h3>
                      <button
                        type="button"
                        onClick={() => setExpandedWorkloads(!expandedWorkloads)}
                        className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        {expandedWorkloads ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        {expandedWorkloads ? 'Hide' : 'Show'} Workloads
                      </button>
                    </div>
                    {expandedWorkloads && (
                      <div className="space-y-3">
                        {RAILWAY_WORKLOADS.map((wl, idx) => (
                          <button
                            key={wl.name}
                            type="button"
                            onClick={() => handleWorkloadSelect(wl)}
                            className={`w-full text-left p-4 rounded-lg border transition-all ${
                              workload.selected_workload === wl.name
                                ? 'border-cyan-500 bg-cyan-500/10'
                                : 'border-navy-700/50 hover:border-cyan-500/30 hover:bg-navy-850/50'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="font-semibold text-white">{wl.name}</div>
                                <div className="text-sm text-navy-400">{wl.description}</div>
                                <div className="text-xs text-navy-500 mt-1">
                                  Data: {formatNumber(wl.data_size_bytes)} bytes • Latency: {wl.device_latency_cycles} cycles • Requests: {wl.request_count}
                                </div>
                              </div>
                              <RefreshCw size={18} className="text-cyan-400" />
                            </div>
                          </button>
                        ))}
                        <div className="pt-2 border-t border-navy-700/50">
                          <label className="label">Custom Data Size (bytes)</label>
                          <input
                            type="number"
                            value={workload.data_size_bytes}
                            onChange={e => updateWorkload('data_size_bytes', parseInt(e.target.value))}
                            min="1"
                            max="100000000"
                            className="input"
                          />
                        </div>
                      </div>
                    )}
                    {!expandedWorkloads && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                          <label className="label">Data Size (bytes)</label>
                          <input
                            type="number"
                            value={workload.data_size_bytes}
                            onChange={e => updateWorkload('data_size_bytes', parseInt(e.target.value))}
                            min="1"
                            max="100000000"
                            className="input"
                          />
                        </div>
                        <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                          <label className="label">Device Latency (cycles)</label>
                          <select
                            value={workload.device_latency_cycles}
                            onChange={e => updateWorkload('device_latency_cycles', parseInt(e.target.value))}
                            className="select"
                          >
                            {DEVICE_LATENCY_OPTIONS.map(opt => (
                              <option key={opt} value={opt}>{opt} cycles</option>
                            ))}
                          </select>
                        </div>
                        <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                          <label className="label">Request Count</label>
                          <input
                            type="number"
                            value={workload.request_count}
                            onChange={e => updateWorkload('request_count', parseInt(e.target.value))}
                            min="1"
                            max="1000"
                            className="input"
                          />
                        </div>
                      </div>
                    )}
                  </div>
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              {/* Programmed I/O */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                    <Cpu size={20} className="text-orange-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Programmed I/O</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">Total Polling Ops</span><span className="font-mono text-orange-400">{formatNumber(pio.total_polling_ops)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Polling Cycles</span><span className="font-mono text-white">{formatCycles(pio.cpu_polling_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Busy Cycles</span><span className="font-mono text-white">{formatCycles(pio.cpu_busy_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Device Waiting Cycles</span><span className="font-mono text-navy-400">{formatCycles(pio.device_waiting_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Transfer Cycles</span><span className="font-mono text-white">{formatCycles(pio.transfer_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Total Elapsed Cycles</span><span className="font-mono text-white font-semibold">{formatCycles(pio.total_elapsed_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Data Transferred</span><span className="font-mono text-white">{formatNumber(pio.data_transferred)} bytes</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Utilization</span><span className="font-mono text-emerald-400">{formatRatio(pio.cpu_utilization)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Throughput</span><span className="font-mono text-blue-400">{formatThroughput(pio.throughput)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Overhead Cycles</span><span className="font-mono text-yellow-400">{formatCycles(pio.overhead_cycles)}</span></div>
                </div>
              </div>

              {/* Interrupt-Driven I/O */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                    <Zap size={20} className="text-yellow-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Interrupt-Driven I/O</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">Interrupt Count</span><span className="font-mono text-yellow-400">{formatNumber(interrupt.interrupt_count)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Interrupt Handling Cycles</span><span className="font-mono text-white">{formatCycles(interrupt.interrupt_handling_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Context Switch Overhead</span><span className="font-mono text-white">{formatCycles(interrupt.context_switch_overhead)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Busy Cycles</span><span className="font-mono text-white">{formatCycles(interrupt.cpu_busy_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Device Waiting Cycles</span><span className="font-mono text-navy-400">{formatCycles(interrupt.device_waiting_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Transfer Cycles</span><span className="font-mono text-white">{formatCycles(interrupt.transfer_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Total Elapsed Cycles</span><span className="font-mono text-white font-semibold">{formatCycles(interrupt.total_elapsed_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Data Transferred</span><span className="font-mono text-white">{formatNumber(interrupt.data_transferred)} bytes</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Utilization</span><span className="font-mono text-emerald-400">{formatRatio(interrupt.cpu_utilization)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Throughput</span><span className="font-mono text-blue-400">{formatThroughput(interrupt.throughput)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Overhead Cycles</span><span className="font-mono text-yellow-400">{formatCycles(interrupt.overhead_cycles)}</span></div>
                </div>
              </div>

              {/* DMA */}
              <div className="section card-hover">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                    <HardDrive size={20} className="text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">DMA</h3>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-navy-300">DMA Setup Cycles</span><span className="font-mono text-green-400">{formatCycles(dma.dma_setup_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">DMA Transfer Cycles</span><span className="font-mono text-white">{formatCycles(dma.dma_transfer_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Busy Cycles</span><span className="font-mono text-white">{formatCycles(dma.cpu_busy_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Completion Interrupt Overhead</span><span className="font-mono text-white">{formatCycles(dma.completion_interrupt_overhead)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Total Elapsed Cycles</span><span className="font-mono text-white font-semibold">{formatCycles(dma.total_elapsed_cycles)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Data Transferred</span><span className="font-mono text-white">{formatNumber(dma.data_transferred)} bytes</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">CPU Utilization</span><span className="font-mono text-emerald-400">{formatRatio(dma.cpu_utilization)}</span></div>
                  <div className="flex justify-between"><span className="text-navy-300">Throughput</span><span className="font-mono text-blue-400">{formatThroughput(dma.throughput)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-navy-700/50"><span className="text-navy-300">Overhead Cycles</span><span className="font-mono text-yellow-400">{formatCycles(dma.overhead_cycles)}</span></div>
                </div>
              </div>
            </div>

            {/* Comparison */}
            <div className="section card-hover mb-6" style={{ borderColor: 'rgba(168, 85, 247, 0.3)' }}>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <ArrowRight size={20} className="text-purple-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Comparison & Best Method</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                  <p className="text-sm text-navy-400">PIO vs Interrupt</p>
                  <p className="text-2xl font-bold text-cyan-400 mt-1">{formatSpeedup(comparison.pio_vs_interrupt_speedup)}</p>
                </div>
                <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                  <p className="text-sm text-navy-400">PIO vs DMA</p>
                  <p className="text-2xl font-bold text-blue-400 mt-1">{formatSpeedup(comparison.pio_vs_dma_speedup)}</p>
                </div>
                <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-4">
                  <p className="text-sm text-navy-400">Interrupt vs DMA</p>
                  <p className="text-2xl font-bold text-purple-400 mt-1">{formatSpeedup(comparison.interrupt_vs_dma_speedup)}</p>
                </div>
                <div className="rounded-xl bg-navy-900/50 border border-emerald-500/30 p-4">
                  <p className="text-sm text-navy-400">Best Method</p>
                  <p className="text-xl font-bold text-emerald-400 mt-1">{comparison.best_method || '—'}</p>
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

export default IOInterface;