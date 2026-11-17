import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';

function IOInterface() {
  const [transferSize, setTransferSize] = useState(1024 * 1024); // 1MB
  const [bandwidth, setBandwidth] = useState(1000); // MB/s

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
          <h1 className="text-3xl font-bold text-primary mb-2">I/O Interface</h1>
          <p className="text-gray-400">Programmed I/O, Interrupt-driven I/O, and DMA simulation</p>
        </motion.div>

        <div className="space-y-6">
          <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
            <h2 className="text-xl font-semibold text-primary mb-4">Transfer Configuration</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Transfer Size (MB)</label>
                <input
                  type="number"
                  value={transferSize / (1024 * 1024)}
                  onChange={(e) => setTransferSize(parseInt(e.target.value) * 1024 * 1024)}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">DMA Bandwidth (MB/s)</label>
                <input
                  type="number"
                  value={bandwidth}
                  onChange={(e) => setBandwidth(parseInt(e.target.value))}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-secondary/50 rounded-xl border border-primary/20 p-4 text-center">
              <div className="text-sm text-gray-400 mb-2">Programmed I/O</div>
              <div className="text-2xl font-bold text-error">{((transferSize / bandwidth) * 1000000 / transferSize * 100).toFixed(1)}% CPU</div>
              <div className="text-xs text-gray-500 mt-1">100% CPU overhead</div>
            </div>
            <div className="bg-secondary/50 rounded-xl border border-primary/20 p-4 text-center">
              <div className="text-sm text-gray-400 mb-2">Interrupt-driven I/O</div>
              <div className="text-2xl font-bold text-warning">~5% CPU</div>
              <div className="text-xs text-gray-500 mt-1">Interrupt handling overhead</div>
            </div>
            <div className="bg-secondary/50 rounded-xl border border-primary/20 p-4 text-center">
              <div className="text-sm text-gray-400 mb-2">DMA</div>
              <div className="text-2xl font-bold text-success">0% CPU</div>
              <div className="text-xs text-gray-500 mt-1">Fully CPU offload</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default IOInterface;