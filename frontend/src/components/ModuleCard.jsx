import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, ArrowRight, Cpu, HardDrive, Binary, Server, Zap, Database, BarChart3 } from 'lucide-react';

const moduleIcons = {
  'Cache Lab': Cpu,
  'Virtual Memory': HardDrive,
  'IEEE 754': Binary,
  'I/O Interface': Server,
  'Peak Load': Zap,
  'History': Database,
  'Analytics': BarChart3,
};

const moduleColors = {
  'Cache Lab': 'from-cyan-500 to-blue-500',
  'Virtual Memory': 'from-emerald-500 to-teal-500',
  'IEEE 754': 'from-amber-500 to-orange-500',
  'I/O Interface': 'from-purple-500 to-pink-500',
  'Peak Load': 'from-red-500 to-rose-500',
  'History': 'from-blue-500 to-indigo-500',
  'Analytics': 'from-violet-500 to-fuchsia-500',
};

const moduleDescriptions = {
  'Cache Lab': 'Configure L1/L2/L3 cache hierarchy with FIFO and LRU replacement policies. Visualize hit ratios and AMAT.',
  'Virtual Memory': 'Simulate TLB, page tables, and page replacement algorithms. Track page faults and memory access patterns.',
  'IEEE 754': 'Analyze single and double precision floating-point calculations for railway fare computation. Decompose, classify, and convert.',
  'I/O Interface': 'Compare Programmed I/O, Interrupt-Driven I/O, and DMA for railway ticketing workloads. Measure throughput and CPU utilization.',
  'Peak Load': 'Simulate 100-10,000 booking requests with sequential, random, repetitive, and hotspot access patterns.',
  'History': 'View all completed simulation runs with export capabilities (JSON/CSV) and detailed analytics.',
  'Analytics': 'Comprehensive performance metrics with interactive charts for cache, memory, I/O, and workload analysis.',
};

function ModuleCard({ title, href, index }) {
  const Icon = moduleIcons[title] || Cpu;
  const gradient = moduleColors[title] || 'from-cyan-500 to-blue-500';
  const description = moduleDescriptions[title] || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: index * 0.08, ease: [0.4, 0, 0.2, 1] }}
    >
      <Link
        to={href}
        className="group relative block h-full rounded-2xl bg-gradient-to-br from-navy-900/80 to-navy-850/80 backdrop-blur-xl border border-navy-700/50 hover:border-cyan-500/30 transition-all duration-300 overflow-hidden"
      >
        {/* Gradient border animation */}
        <div className="absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ backgroundImage: `linear-gradient(to right, ${gradient.replace('from-', '').replace('to-', '')})` }} />

        <div className="relative z-10 p-6 h-full flex flex-col">
          {/* Icon */}
          <div className="mb-5">
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:shadow-xl group-hover:shadow-cyan-500/30 transition-all duration-300`}>
              <Icon size={28} className="text-white" />
            </div>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-white mb-3 group-hover:text-cyan-300 transition-colors">
            {title}
          </h3>

          {/* Description */}
          <p className="text-navy-300 text-sm leading-relaxed flex-1 mb-5">
            {description}
          </p>

          {/* Arrow */}
          <div className="flex items-center justify-between pt-4 border-t border-navy-700/50">
            <span className="text-xs font-medium text-navy-400 uppercase tracking-wider">
              Open Module
            </span>
            <motion.div
              whileHover={{ x: 4 }}
              className="w-8 h-8 rounded-lg bg-navy-800/50 flex items-center justify-center text-navy-300 group-hover:bg-cyan-500/20 group-hover:text-cyan-400 transition-all duration-200"
            >
              <ArrowRight size={16} />
            </motion.div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default ModuleCard;