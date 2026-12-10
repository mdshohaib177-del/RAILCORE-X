import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Loader2,
  Activity,
  AlertCircle,
  Cpu,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Calculator,
  Binary,
  Code2,
  Minus,
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import simulationApi from '../api/simulation.api';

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

function formatFloat(value, precision = 4) {
  if (value === undefined || value === null || value === '') return '—';
  return Number(value).toFixed(precision);
}

function getTypeLabel(type) {
  return type === 'single' ? 'Binary32 (Single Precision)' : 'Binary64 (Double Precision)';
}

function getConversionLabel(type) {
  return type === 'single-to-double' ? 'Binary32 → Binary64' : 'Binary64 → Binary32';
}

function IEEE754() {
  const [simId, setSimId] = useState('');
  const [ieee754Data, setIeee754Data] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [decomposeType, setDecomposeType] = useState('single');
  const [value, setValue] = useState('');
  const [classification, setClassification] = useState('');
  const [binaryRepr, setBinaryRepr] = useState('');

  const [precisionRefs, setPrecisionRefs] = useState(null);
  const [conversionType, setConversionType] = useState('single-to-double');
  const [conversionValue, setConversionValue] = useState('');

  const [fare, setFare] = useState(150.00);
  const [tax, setTax] = useState(18.0);
  const [reservation, setReservation] = useState(25.00);
  const [expandedDecompose, setExpandedDecompose] = useState(true);
  const [expandedPrecision, setExpandedPrecision] = useState(false);
  const [expandedConversion, setExpandedConversion] = useState(false);
  const [expandedFare, setExpandedFare] = useState(false);

  const calculateTotal = () => {
    const taxAmount = fare * (tax / 100);
    return fare + taxAmount + reservation;
  };

  // Fetch IEEE754 data from backend
  const loadIeee754Data = async (id) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/ieee754/${id}`);
      if (!response.ok) {
        throw new Error('Simulation not found');
      }
      const data = await response.json();
      setIeee754Data(data);
      setSimId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load IEEE754 data');
    } finally {
      setIsLoading(false);
    }
  };

  // Decompose a float/single value
  const handleDecompose = async () => {
    if (!value) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ieee754/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: parseFloat(value), type: decomposeType }),
      });
      if (!response.ok) throw new Error('Decomposition failed');
      const data = await response.json();
      setClassification(data.classification);
      setBinaryRepr(data.binary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decomposition failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Classify a value
  const handleClassify = async () => {
    if (!value) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ieee754/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: parseFloat(value), type: decomposeType }),
      });
      if (!response.ok) throw new Error('Classification failed');
      const data = await response.json();
      setClassification(data.classification);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Classification failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Compare precision
  const handlePrecisionCompare = async () => {
    if (!value || !conversionValue) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ieee754/precision-compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: parseFloat(conversionValue),
          single: parseFloat(value),
          double: parseFloat(conversionValue),
          type: decomposeType,
        }),
      });
      if (!response.ok) throw new Error('Precision compare failed');
      const data = await response.json();
      setPrecisionRefs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Precision comparison failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Convert between single and double
  const handleConvert = async () => {
    if (!conversionValue) return;
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ieee754/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          value: parseFloat(conversionValue),
          type: conversionType,
        }),
      });
      if (!response.ok) throw new Error('Conversion failed');
      const data = await response.json();
      setBinaryRepr(data.binary);
      setClassification(data.classification);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSim = () => {
    if (!simId.trim()) return;
    loadIeee754Data(simId.trim());
  };

  const renderBinaryBits = (binaryStr) => {
    if (!binaryStr) return null;
    const bits = binaryStr.split('');
    return (
      <div className="flex flex-wrap gap-1 font-mono text-xs">
        {bits.map((bit, idx) => (
          <span
            key={idx}
            className={`w-8 h-8 flex items-center justify-center rounded ${idx < (decomposeType === 'single' ? 1 : 1) ? 'bg-purple-500/20 text-purple-400' : idx < (decomposeType === 'single' ? 9 : 12) ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}
          >
            {bit}
          </span>
        ))}
      </div>
    );
  };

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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Binary size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">IEEE 754 Floating Point</h1>
              <p className="text-navy-300">Floating-point decomposition, classification, precision analysis, and railway fare calculations</p>
            </div>
          </div>
        </div>

        {/* Simulation ID Input */}
        <section className="section card-hover mb-8">
          <h2 className="section-title">
            <Code2 size={22} className="text-purple-400" />
            Load Simulation Results
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="label">Simulation ID</label>
              <input
                type="text"
                value={simId}
                onChange={(e) => setSimId(e.target.value)}
                placeholder="Enter simulation ID (e.g., sim_abc123)"
                className="input font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleLoadSim}
              disabled={isLoading || !simId.trim()}
              className="btn-secondary self-end"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Load
                </>
              )}
            </button>
          </div>
        </section>

        {/* Simulation Results */}
        {simId && ieee754Data && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <Activity size={24} className="text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Simulation Results (Simulation: <span className="font-mono text-cyan-400">{simId}</span>)</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Calculations</p>
                <p className="text-3xl font-bold text-cyan-400 mt-1">{formatNumber(ieee754Data.calculations)}</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Precision Errors</p>
                <p className="text-3xl font-bold text-red-400 mt-1">{formatNumber(ieee754Data.precision_errors)}</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Binary32 Ops</p>
                <p className="text-3xl font-bold text-blue-400 mt-1">{formatNumber(ieee754Data.binary32_ops)}</p>
              </div>
              <div className="section card-hover">
                <p className="text-sm text-navy-400">Binary64 Ops</p>
                <p className="text-3xl font-bold text-purple-400 mt-1">{formatNumber(ieee754Data.binary64_ops)}</p>
              </div>
            </div>

            {(ieee754Data.binary32_representations && ieee754Data.binary32_representations.length > 0) ||
             (ieee754Data.binary64_representations && ieee754Data.binary64_representations.length > 0) && (
              <div className="section card-hover mb-6">
                <h3 className="section-title">Stored Representations</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {ieee754Data.binary32_representations && ieee754Data.binary32_representations.length > 0 && (
                    <div className="rounded-xl bg-navy-900/50 border border-blue-500/30 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 rounded bg-blue-500/20 flex items-center justify-center">
                          <Code2 size={16} className="text-blue-400" />
                        </div>
                        <h4 className="font-semibold text-blue-400">Binary32</h4>
                      </div>
                      <p className="font-mono text-xs text-navy-200 break-all">{ieee754Data.binary32_representations[0]}</p>
                    </div>
                  )}
                  {ieee754Data.binary64_representations && ieee754Data.binary64_representations.length > 0 && (
                    <div className="rounded-xl bg-navy-900/50 border border-purple-500/30 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 rounded bg-purple-500/20 flex items-center justify-center">
                          <Code2 size={16} className="text-purple-400" />
                        </div>
                        <h4 className="font-semibold text-purple-400">Binary64</h4>
                      </div>
                      <p className="font-mono text-xs text-navy-200 break-all">{ieee754Data.binary64_representations[0]}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {ieee754Data.precision_comparisons && ieee754Data.precision_comparisons.length > 0 && (
              <div className="section card-hover mb-6">
                <h3 className="section-title">Precision Comparisons</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-navy-700/50">
                        <th className="text-left pb-3 text-sm text-navy-400">#</th>
                        <th className="text-left pb-3 text-sm text-navy-400">Reference</th>
                        <th className="text-left pb-3 text-sm text-navy-400">Single</th>
                        <th className="text-left pb-3 text-sm text-navy-400">Double</th>
                        <th className="text-left pb-3 text-sm text-navy-400">Loss</th>
                        <th className="text-left pb-3 text-sm text-navy-400">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ieee754Data.precision_comparisons.map((pc, idx) => (
                        <tr key={idx} className="border-b border-navy-700/30 last:border-0">
                          <td className="py-3 font-mono text-navy-300">{idx}</td>
                          <td className="py-3 font-mono text-xs text-navy-200">{pc.reference_value}</td>
                          <td className="py-3 font-mono text-xs text-blue-400">{pc.single_value}</td>
                          <td className="py-3 font-mono text-xs text-purple-400">{pc.double_value}</td>
                          <td className="py-3">
                            <span className={`badge ${pc.has_precision_loss ? 'badge-error' : 'badge-success'}`}>
                              {pc.has_precision_loss ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="py-3 font-mono text-xs text-red-400">{pc.representation_error.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.section>
        )}

        {/* Error Display */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex gap-3"
          >
            <AlertCircle size={22} className="shrink-0" />
            <div>
              <h3 className="font-semibold">Error</h3>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Decomposition Panel */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Binary size={22} className="text-cyan-400" />
              Decompose Floating-Point Value
            </h2>
            <button
              onClick={() => setExpandedDecompose(!expandedDecompose)}
              className="btn-ghost"
            >
              {expandedDecompose ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedDecompose ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedDecompose && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <div className="rounded-xl bg-navy-900/50 border border-cyan-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                        <Binary size={20} className="text-cyan-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-cyan-400">Input</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="label">Value <span className="text-cyan-400 font-mono text-sm">[{getTypeLabel(decomposeType)}]</span></label>
                        <input
                          type="number"
                          value={value}
                          onChange={(e) => setValue(e.target.value)}
                          className="input font-mono"
                          step="any"
                          placeholder="e.g., 150.25, -0.001, 3.14159"
                        />
                      </div>
                      <div>
                        <label className="label">Precision Type</label>
                        <select
                          value={decomposeType}
                          onChange={(e) => setDecomposeType(e.target.value)}
                          className="select"
                        >
                          <option value="single">Binary32 (Single Precision)</option>
                          <option value="double">Binary64 (Double Precision)</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={handleDecompose}
                        disabled={isLoading || !value}
                        className="btn-primary flex-1"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Search size={18} />
                            Decompose
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleClassify}
                        disabled={isLoading || !value}
                        className="btn-secondary"
                      >
                        <Code2 size={18} />
                        Classify
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                        <Activity size={20} className="text-emerald-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-emerald-400">Results</h3>
                    </div>
                    {classification && (
                      <div className="mb-5 p-4 rounded-xl bg-navy-900/50 border border-emerald-500/30">
                        <p className="text-sm text-navy-400">Classification</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{classification}</p>
                      </div>
                    )}
                    {binaryRepr && (
                      <div className="mb-5">
                        <p className="text-sm text-navy-400">Binary Representation</p>
                        <div className="mt-2 p-4 rounded-xl bg-navy-950/80 border border-navy-700/50 overflow-x-auto">
                          {renderBinaryBits(binaryRepr)}
                          <div className="mt-3 pt-3 border-t border-navy-700/50 flex flex-wrap gap-2 text-xs text-navy-400">
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-purple-500/20"></span> Sign</span>
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500/20"></span> Exponent</span>
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500/20"></span> Mantissa</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {!classification && !binaryRepr && value && (
                      <div className="text-center py-8 text-navy-400">
                        <Activity size={32} className="mx-auto mb-3 text-navy-500" />
                        <p>Enter a value and click Decompose to see analysis</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Precision Comparison Panel */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <ArrowUpRight size={22} className="text-purple-400" />
              Precision Comparison
            </h2>
            <button
              onClick={() => setExpandedPrecision(!expandedPrecision)}
              className="btn-ghost"
            >
              {expandedPrecision ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedPrecision ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedPrecision && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <div className="rounded-xl bg-navy-900/50 border border-purple-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <ArrowUpRight size={20} className="text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-purple-400">Compare Values</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="label">Reference Value (High Precision)</label>
                        <input
                          type="number"
                          value={conversionValue}
                          onChange={(e) => setConversionValue(e.target.value)}
                          className="input font-mono"
                          step="any"
                          placeholder="e.g., 150.123456789"
                        />
                      </div>
                      <div>
                        <label className="label">Test Value (Lower Precision)</label>
                        <input
                          type="number"
                          value={value}
                          onChange={(e) => setValue(e.target.value)}
                          className="input font-mono"
                          step="any"
                          placeholder="e.g., 150.123"
                        />
                      </div>
                      <div>
                        <label className="label">Test Precision Type</label>
                        <select
                          value={decomposeType}
                          onChange={(e) => setDecomposeType(e.target.value)}
                          className="select"
                        >
                          <option value="single">Binary32 (Single)</option>
                          <option value="double">Binary64 (Double)</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handlePrecisionCompare}
                      disabled={isLoading || !value || !conversionValue}
                      className="btn-primary w-full"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Comparing...
                        </>
                      ) : (
                        <>
                          <ArrowUpRight size={18} />
                          Compare Precision
                        </>
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Calculator size={20} className="text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-purple-400">Comparison Results</h3>
                    </div>
                    {precisionRefs && (
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-navy-300">Reference</span>
                          <span className="font-mono text-white">{precisionRefs.reference}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-navy-300">Single Precision</span>
                          <span className="font-mono text-blue-400">{precisionRefs.single}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-navy-300">Double Precision</span>
                          <span className="font-mono text-purple-400">{precisionRefs.double}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-navy-300">Reconstruction</span>
                          <span className="font-mono text-cyan-400">{precisionRefs.reconstruction}</span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-navy-700/50">
                          <span className="text-navy-300">Precision Loss</span>
                          <span className={`font-semibold ${precisionRefs.hasPrecisionLoss ? 'text-red-400' : 'text-emerald-400'}`}>
                            {precisionRefs.hasPrecisionLoss ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-navy-300">Representation Error</span>
                          <span className="font-mono text-red-400">{precisionRefs.representationError.toFixed(4)}</span>
                        </div>
                      </div>
                    )}
                    {!precisionRefs && (
                      <div className="text-center py-8 text-navy-400">
                        <Calculator size={32} className="mx-auto mb-3 text-navy-500" />
                        <p>Enter values and click Compare Precision</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Conversion Panel */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <RefreshCw size={22} className="text-blue-400" />
              {getConversionLabel(conversionType)} Conversion
            </h2>
            <button
              onClick={() => setExpandedConversion(!expandedConversion)}
              className="btn-ghost"
            >
              {expandedConversion ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedConversion ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedConversion && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <div className="rounded-xl bg-navy-900/50 border border-blue-500/30 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                        <RefreshCw size={20} className="text-blue-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-blue-400">Convert Value</h3>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="label">Value</label>
                        <input
                          type="number"
                          value={conversionValue}
                          onChange={(e) => setConversionValue(e.target.value)}
                          className="input font-mono"
                          step="any"
                          placeholder="e.g., 150.25"
                        />
                      </div>
                      <div>
                        <label className="label">Conversion Direction</label>
                        <select
                          value={conversionType}
                          onChange={(e) => setConversionType(e.target.value)}
                          className="select"
                        >
                          <option value="single-to-double">Binary32 → Binary64</option>
                          <option value="double-to-single">Binary64 → Binary32</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleConvert}
                      disabled={isLoading || !conversionValue}
                      className="btn-primary w-full"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Converting...
                        </>
                      ) : (
                        <>
                          <RefreshCw size={18} />
                          Convert
                        </>
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl bg-navy-900/50 border border-navy-700/50 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                        <Code2 size={20} className="text-blue-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-blue-400">Conversion Result</h3>
                    </div>
                    {binaryRepr && (
                      <div className="mb-5">
                        <p className="text-sm text-navy-400">Result Binary</p>
                        <div className="mt-2 p-4 rounded-xl bg-navy-950/80 border border-navy-700/50 overflow-x-auto">
                          {renderBinaryBits(binaryRepr)}
                          <div className="mt-3 pt-3 border-t border-navy-700/50 flex flex-wrap gap-2 text-xs text-navy-400">
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-purple-500/20"></span> Sign</span>
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500/20"></span> Exponent</span>
                            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500/20"></span> Mantissa</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {classification && (
                      <div className="p-4 rounded-xl bg-navy-900/50 border border-emerald-500/30">
                        <p className="text-sm text-navy-400">Result Classification</p>
                        <p className="text-xl font-bold text-emerald-400 mt-1">{classification}</p>
                      </div>
                    )}
                    {!binaryRepr && !classification && conversionValue && (
                      <div className="text-center py-8 text-navy-400">
                        <Code2 size={32} className="mx-auto mb-3 text-navy-500" />
                        <p>Enter a value and click Convert</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Fare Calculator */}
        <section className="section card-hover mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="section-title">
              <Calculator size={22} className="text-amber-400" />
              Railway Fare Calculator (Single Precision)
            </h2>
            <button
              onClick={() => setExpandedFare(!expandedFare)}
              className="btn-ghost"
            >
              {expandedFare ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              <span className="hidden sm:inline">{expandedFare ? 'Collapse' : 'Expand'}</span>
            </button>
          </div>

          <AnimatePresence>
            {expandedFare && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                  <div className="rounded-xl bg-navy-900/50 border border-amber-500/30 p-5">
                    <label className="label">Base Fare (₹)</label>
                    <input
                      type="number"
                      value={fare}
                      onChange={(e) => setFare(parseFloat(e.target.value))}
                      className="input font-mono"
                      step="0.01"
                    />
                  </div>
                  <div className="rounded-xl bg-navy-900/50 border border-amber-500/30 p-5">
                    <label className="label">GST Rate (%)</label>
                    <input
                      type="number"
                      value={tax}
                      onChange={(e) => setTax(parseFloat(e.target.value))}
                      className="input font-mono"
                      step="0.1"
                    />
                  </div>
                  <div className="rounded-xl bg-navy-900/50 border border-amber-500/30 p-5">
                    <label className="label">Reservation Charge (₹)</label>
                    <input
                      type="number"
                      value={reservation}
                      onChange={(e) => setReservation(parseFloat(e.target.value))}
                      className="input font-mono"
                      step="0.01"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/30 p-6 text-center">
                  <p className="text-sm text-navy-400 mb-2">Total Fare (Single Precision)</p>
                  <p className="text-4xl font-bold text-amber-400">₹ {calculateTotal().toFixed(2)}</p>
                  <p className="text-xs text-navy-500 mt-2">Calculated using Binary32 floating-point arithmetic</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </motion.div>
  );
}

export default IEEE754;