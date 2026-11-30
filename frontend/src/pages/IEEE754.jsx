import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';

const Card = ({ children, className = '' }) => (
  <div className={`bg-secondary/50 backdrop-blur-sm border border-primary/20 rounded-xl p-6 ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ children }) => (
  <div className="mb-4">{children}</div>
);

const CardTitle = ({ children, className = '' }) => (
  <h3 className={`text-xl font-bold text-primary mb-2 ${className}`}>{children}</h3>
);

const CardContent = ({ children }) => (
  <div>{children}</div>
);

const Button = ({ children, onClick, className = '', disabled, type = 'button' }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`w-full bg-primary text-white py-2 rounded-lg hover:bg-cyan-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

function IEEE754() {
  const [simId, setSimId] = useState('');
  const [ieee754Data, setIeee754Data] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [decomposeType, setDecomposeType] = useState('single');
  const [value, setValue] = useState('');

  const [classification, setClassification] = useState<string>('');
  const [binaryRepr, setBinaryRepr] = useState<string>('');

  const [precisionRefs, setPrecisionRefs] = useState(null);
  const [conversionType, setConversionType] = useState('single-to-double');
  const [conversionValue, setConversionValue] = useState('');

  const [fare, setFare] = useState(150.00);
  const [tax, setTax] = useState(18.0);
  const [reservation, setReservation] = useState(25.00);

  // Fetch IEEE754 data from backend
  const loadIeee754Data = async (id) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/ieee754/${id}`);
      if (!response.ok) {
        throw new Error('Simulation not found');
      }
      const data = await response.json();
      setIeee754Data(data);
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
    setError(null);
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
    setError(null);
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
    setError(null);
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
    setError(null);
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

  // Calculate fare
  const calculateTotal = () => {
    const taxAmount = fare * (tax / 100);
    return fare + taxAmount + reservation;
  };

  // Helper to get type label
  const getTypeLabel = (type) => type === 'single' ? 'Binary32 (Single Precision)' : 'Binary64 (Double Precision)';

  // Helper to get conversion label
  const getConversionLabel = (type) => type === 'single-to-double' ? 'Binary32 → Binary64' : 'Binary64 → Binary32';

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
          <h1 className="text-3xl font-bold text-primary mb-2">IEEE 754 Floating Point</h1>
          <p className="text-gray-400">Floating-point decomposition, classification, and precision analysis</p>
        </motion.div>

        {/* Simulation Data Section */}
        {simId && ieee754Data && (
          <Card>
            <CardHeader>
              <CardTitle>Simulation IEEE754 Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-300">Calculations</p>
                  <p className="text-lg font-medium">{ieee754Data.calculations || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-300">Precision Errors</p>
                  <p className="text-lg font-medium">{ieee754Data.precision_errors || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-300">Binary32 Ops</p>
                  <p className="text-lg font-medium">{ieee754Data.binary32_ops || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-300">Binary64 Ops</p>
                  <p className="text-lg font-medium">{ieee754Data.binary64_ops || 0}</p>
                </div>
              </div>

              {ieee754Data.binary32_representations && ieee754Data.binary32_representations.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-300">Binary32 Representations</p>
                  <p className="text-xs text-gray-400 truncate max-w-xs">{ieee754Data.binary32_representations[0] || '—'}</p>
                </div>
              )}

              {ieee754Data.binary64_representations && ieee754Data.binary64_representations.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-300">Binary64 Representations</p>
                  <p className="text-xs text-gray-400 truncate max-w-xs">{ieee754Data.binary64_representations[0] || '—'}</p>
                </div>
              )}

              {ieee754Data.precision_comparisons && ieee754Data.precision_comparisons.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {ieee754Data.precision_comparisons.map((pc, idx) => (
                    <div key={idx} className="p-3 bg-secondary/50 rounded-lg">
                      <p className="text-xs text-gray-400">Comp #{idx}</p>
                      <p className="text-sm font-medium">Reference: {pc.reference_value}</p>
                      <p className="text-sm">Single: {pc.single_value}</p>
                      <p className="text-sm">Double: {pc.double_value}</p>
                      <p className="text-xs text-gray-500">Loss: {pc.has_precision_loss ? 'Yes' : 'No'}</p>
                      <p className="text-xs">Error: {pc.representation_error.toFixed(4)}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Decomposition Panel */}
        <Card>
          <CardHeader>
            <CardTitle>Decompose Floating-Point Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Value{' '}
                  <span className="text-primary font-medium">{getTypeLabel(decomposeType)}</span>
                </label>
                <input
                  type="number"
                  value
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  step="any"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                <select
                  value={decomposeType}
                  onChange={(e) => setDecomposeType(e.target.value)}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                >
                  <option value="single">Binary32 (Single Precision)</option>
                  <option value="double">Binary64 (Double Precision)</option>
                </select>
              </div>
            </div>
            <Button
              onClick={handleDecompose}
              className="w-full bg-primary text-white py-2 rounded-lg hover:bg-cyan-600 transition-colors"
            >
              Decompose
            </Button>
          </CardContent>
        </Card>

        {/* Classification & Binary Representation */}
        {value && (
          <Card>
            <CardHeader>
              <CardTitle>{getTypeLabel(decomposeType)} Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              {classification && (
                <div className="mb-4">
                  <p className="text-sm text-gray-300">Classification</p>
                  <p className="text-lg font-medium text-primary">{classification}</p>
                </div>
              )}

              {binaryRepr && (
                <div>
                  <p className="text-sm text-gray-300">Binary Representation</p>
                  <p className="text-xs monospace bg-gray-900/50 rounded p-2 w-full truncate max-w-xs" title={binaryRepr}>
                    {binaryRepr}
                  </p>
                </div>
              )}

              {!classification && !binaryRepr && value && isLoading && (
                <p className="text-sm text-gray-400">Analyzing…</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Precision Comparison Panel */}
        {value && conversionValue && (
          <Card>
            <CardHeader>
              <CardTitle>Precision Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-300">Reference Value</p>
                  <input
                    type="number"
                    value={conversionValue}
                    onChange={(e) => setConversionValue(e.target.value)}
                    className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                    step="any"
                  />
                </div>
                <div>
                  <p className="text-sm text-gray-300">Test Value</p>
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                    step="any"
                  />
                </div>
              </div>

              <Button
                onClick={handlePrecisionCompare}
                className="w-full bg-primary text-white py-2 rounded-lg hover:bg-cyan-600 transition-colors mt-2"
              >
                Compare Precision
              </Button>

              {precisionRefs && (
                <div className="mt-4 p-4 bg-secondary/50 rounded-lg">
                  <p className="text-sm text-gray-300">Results</p>
                  <p className="text-xs text-gray-400">Reference: {precisionRefs.reference}</p>
                  <p className="text-xs text-gray-400">Single Precision: {precisionRefs.single}</p>
                  <p className="text-xs text-gray-400">Double Precision: {precisionRefs.double}</p>
                  <p className="text-xs text-gray-400">Reconstruction: {precisionRefs.reconstruction}</p>
                  <p className="text-xs text-gray-500">
                    Precision Loss: {precisionRefs.hasPrecisionLoss ? 'Yes' : 'No'}
                  </p>
                  <p className="text-xs text-gray-500">Representation Error: {precisionRefs.representationError.toFixed(4)}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Conversion Panel */}
        {conversionValue && (
          <Card>
            <CardHeader>
              <CardTitle>{getConversionLabel(conversionType)} Conversion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-300">Value</p>
                  <input
                    type="number"
                    value={conversionValue}
                    onChange={(e) => setConversionValue(e.target.value)}
                    className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                    step="any"
                  />
                </div>
                <div>
                  <p className="text-sm text-gray-300">Conversion Type</p>
                  <select
                    value={conversionType}
                    onChange={(e) => setConversionType(e.target.value)}
                    className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  >
                    <option value="single-to-double">Binary32 → Binary64</option>
                    <option value="double-to-single">Binary64 → Binary32</option>
                  </select>
                </div>
              </div>

              <Button
                onClick={handleConvert}
                className="w-full bg-primary text-white py-2 rounded-lg hover:bg-cyan-600 transition-colors mt-2"
              >
                Convert
              </Button>

              {binaryRepr && (
                <div>
                  <p className="text-sm text-gray-300">Result Binary</p>
                  <p className="text-xs monospace bg-gray-900/50 rounded p-2 w-full truncate max-w-xs" title={binaryRepr}>
                    {binaryRepr}
                  </p>
                </div>
              )}

              {classification && (
                <div>
                  <p className="text-sm text-gray-300">Result Classification</p>
                  <p className="text-lg font-medium text-primary">{classification}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Fare Calculator (existing) */}
        <Card>
          <CardHeader>
            <CardTitle>Fare Calculator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Base Fare (₹)</label>
                <input
                  type="number"
                  value={fare}
                  onChange={(e) => setFare(parseFloat(e.target.value))}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">GST Rate (%)</label>
                <input
                  type="number"
                  value={tax}
                  onChange={(e) => setTax(parseFloat(e.target.value))}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Reservation Charge (₹)</label>
                <input
                  type="number"
                  value={reservation}
                  onChange={(e) => setReservation(parseFloat(e.target.value))}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                />
              </div>
            </div>

            <div className="bg-background rounded-lg p-4 text-center">
              <div className="text-sm text-gray-400 mb-2">Total Fare (Single Precision)</div>
              <div className="text-3xl font-bold text-primary">₹ {calculateTotal().toFixed(2)}</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

export default IEEE754;