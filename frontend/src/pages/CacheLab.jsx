import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

function CacheLab() {
  const [config, setConfig] = useState({
    l1_size: 32768,
    l1_associativity: 4,
    l2_size: 524288,
    l2_associativity: 8,
    l3_size: 8388608,
    l3_associativity: 16
  });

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
          <h1 className="text-3xl font-bold text-primary mb-2">Cache Lab</h1>
          <p className="text-gray-400">Configure and compare cache hierarchies</p>
        </motion.div>

        <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
          <h2 className="text-xl font-semibold text-primary mb-4">Cache Configuration</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                L1 Cache Size (KB)
              </label>
              <input
                type="number"
                value={config.l1_size / 1024}
                onChange={(e) => setConfig({...config, l1_size: e.target.value * 1024})}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary focus:outline-none focus:border-primary"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                L1 Associativity
              </label>
              <select
                value={config.l1_associativity}
                onChange={(e) => setConfig({...config, l1_associativity: parseInt(e.target.value)})}
                className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary focus:outline-none focus:border-primary"
              >
                <option value={2}>2-way</option>
                <option value={4}>4-way</option>
                <option value={8}>8-way</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">L2 Size (KB)</label>
                <input
                  type="number"
                  value={config.l2_size / 1024}
                  onChange={(e) => setConfig({...config, l2_size: e.target.value * 1024})}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  min="64"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">L2 Associativity</label>
                <select
                  value={config.l2_associativity}
                  onChange={(e) => setConfig({...config, l2_associativity: parseInt(e.target.value)})}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                >
                  <option value={4}>4-way</option>
                  <option value={8}>8-way</option>
                  <option value={16}>16-way</option>
                </select>
              </div>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            className="mt-6 px-6 py-3 bg-gradient-to-r from-primary to-cyan-500 text-white rounded-lg font-semibold hover:scale-105 transition-transform"
          >
            Run Simulation
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

export default CacheLab;