import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';

function VirtualMemory() {
  const [workload, setWorkload] = useState({ request_count: 100, pattern: 'hotspot' });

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
          <h1 className="text-3xl font-bold text-primary mb-2">Virtual Memory</h1>
          <p className="text-gray-400">Page tables, TLB simulation, and page replacement algorithms</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
            <h2 className="text-xl font-semibold text-primary mb-4">TLB Configuration</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">TLB Size (entries)</label>
                <input
                  type="number"
                  value="64"
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Replacement Policy</label>
                <select className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary">
                  <option>LRU</option>
                  <option>FIFO</option>
                  <option>Random</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
            <h2 className="text-xl font-semibold text-primary mb-4">Workload</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Request Count</label>
                <input
                  type="number"
                  value={workload.request_count}
                  onChange={(e) => setWorkload({...workload, request_count: parseInt(e.target.value)})}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                  min="100"
                  max="10000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Access Pattern</label>
                <select
                  value={workload.pattern}
                  onChange={(e) => setWorkload({...workload, pattern: e.target.value})}
                  className="w-full bg-background border border-primary/30 rounded-lg px-4 py-2 text-primary"
                >
                  <option value="sequential">Sequential</option>
                  <option value="random">Random</option>
                  <option value="repetitive">Repetitive</option>
                  <option value="hotspot">Hotspot</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default VirtualMemory;