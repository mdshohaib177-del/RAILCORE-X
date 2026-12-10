import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ExternalLink, ChevronRight } from 'lucide-react';
import ModuleCard from '../components/ModuleCard';
import simulationApi from '../api/simulation.api';

const modules = [
  { title: 'Cache Lab', href: '/cache' },
  { title: 'Virtual Memory', href: '/memory' },
  { title: 'IEEE 754', href: '/floating-point' },
  { title: 'I/O Interface', href: '/io' },
  { title: 'Peak Load', href: '/workload' },
  { title: 'History', href: '/history' },
  { title: 'Analytics', href: '/analytics' },
];

function StatCard({ icon: Icon, label, value, color, trend }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl bg-gradient-to-br from-navy-900/80 to-navy-850/80 backdrop-blur-xl border border-navy-700/50 p-6"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-navy-300 text-sm font-medium uppercase tracking-wider mb-2">{label}</p>
          <p className="text-3xl font-bold text-white tabular-nums">{value}</p>
          {trend && (
            <div className="mt-2 flex items-center gap-1">
              <span className={`text-sm font-semibold ${trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-red-400' : 'text-navy-400'}`}>
                {trend > 0 ? '▲' : trend < 0 ? '▼' : '●'} {Math.abs(trend)}%
              </span>
              <span className="text-xs text-navy-400">vs last run</span>
            </div>
          )}
        </div>
       <div className="w-12 h-12 rounded-xl bg-[#DCE4D5] flex items-center justify-center text-[#6B7F5B]">
        <Icon size={24} />
      </div>
      </div>
    </motion.div>
  );
}

function QuickAction({ icon: Icon, label, href, color }) {
  return (
    <Link
      to={href}
className="group flex flex-col items-center gap-3 px-4 py-5 rounded-2xl bg-white border border-[#E6DED1] hover:border-[#6B7F5B] hover:bg-[#F3F0E8] transition-all duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-[#DCE4D5] flex items-center justify-center text-[#6B7F5B] group-hover:bg-[#C7D2BC] transition-colors">
        <Icon size={24} />
      </div>
      <span className="text-sm font-medium text-navy-200 group-hover:text-white transition-colors">{label}</span>
    </Link>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const history = await simulationApi.getHistory();
        if (history.length > 0) {
          const latest = history[0];
          const prev = history[1];
          const cycleTrend = prev ? ((latest.total_cycles - prev.total_cycles) / prev.total_cycles) * 100 : 0;
          setStats({
            totalSimulations: history.length,
            lastRun: latest.experiment_name || `Sim ${latest.id?.slice(0, 8)}`,
            totalCycles: latest.total_cycles?.toLocaleString() || '—',
            cycleTrend: cycleTrend.toFixed(1),
            lastPattern: latest.workload || '—',
          });
        } else {
          setStats({
            totalSimulations: 0,
            lastRun: 'No runs yet',
            totalCycles: '—',
            cycleTrend: 0,
            lastPattern: '—',
          });
        }
      } catch {
        setStats({
          totalSimulations: 0,
          lastRun: 'Error loading',
          totalCycles: '—',
          cycleTrend: 0,
          lastPattern: '—',
        });
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="pt-20 pb-8 px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          className="mb-12"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-navy-900/80 via-navy-850/80 to-navy-900/80 backdrop-blur-2xl border border-navy-700/50 p-8 lg:p-12 overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-500/10 to-transparent rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-blue-600/10 to-transparent rounded-full blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-sm font-medium mb-5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  SYSTEM ONLINE
                </span>
                <h1 className="text-4xl lg:text-5xl font-extrabold text-[#2E3A2F] mb-4 leading-tight">
                  Railway Server Digital Twin
                </h1>   
               <p className="text-lg text-[#6B7F5B] max-w-xl leading-relaxed">
                  A railway systems performance platform for analyzing cache
                  hierarchies, virtual memory, I/O subsystems and floating-point
                  precision under high-volume booking workloads.
                </p>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/workload"
                  className="group inline-flex items-center gap-3 px-7 py-4 rounded-xl bg-[#C96F4F] text-white font-semibold hover:bg-[#B85E40] transition-all duration-300"
                >
                  <ExternalLink size={20} />
                  <span>Run New Simulation</span>
                </Link>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-3 px-7 py-4 rounded-xl bg-navy-800/50 border border-navy-700/50 text-white font-semibold hover:border-cyan-500/30 hover:bg-navy-750/50 transition-all duration-300"
                >
                  View History
                </Link>
              </div>
            </div>
          </div>
        </motion.section>

        {/* System Stats */}
        {stats && !loading && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-12"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatCard
                icon={ExternalLink}
                label="Total Simulations"
                value={stats.totalSimulations}
                color="from-cyan-500 to-blue-500"
              />
              <StatCard
                icon={ExternalLink}
                label="Last Run"
                value={stats.lastRun.length > 20 ? stats.lastRun.slice(0, 20) + '…' : stats.lastRun}
                color="from-emerald-500 to-teal-500"
              />
              <StatCard
                icon={ExternalLink}
                label="Total Cycles"
                value={stats.totalCycles}
                color="from-amber-500 to-orange-500"
                trend={parseFloat(stats.cycleTrend)}
              />
              <StatCard
                icon={ExternalLink}
                label="Access Pattern"
                value={stats.lastPattern}
                color="from-purple-500 to-pink-500"
              />
            </div>
          </motion.section>
        )}

        {/* Quick Actions */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Quick Actions</h2>
            <Link
              to="/workload"
              className="text-sm font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              View All Modules
              <ChevronRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickAction
              icon={ExternalLink}
              label="Cache Lab"
              href="/cache"
              color="from-cyan-500 to-blue-500"
            />
            <QuickAction
              icon={ExternalLink}
              label="Virtual Memory"
              href="/memory"
              color="from-emerald-500 to-teal-500"
            />
            <QuickAction
              icon={ExternalLink}
              label="I/O Interface"
              href="/io"
              color="from-purple-500 to-pink-500"
            />
            <QuickAction
              icon={ExternalLink}
              label="Peak Load"
              href="/workload"
              color="from-red-500 to-rose-500"
            />
          </div>
        </motion.section>

        {/* Module Grid */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-white">Simulation Modules</h2>
            <span className="text-sm text-navy-400">7 active modules</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {modules.map((module, index) => (
              <ModuleCard key={module.title} {...module} index={index} />
            ))}
          </div>
        </motion.section>

        {/* Footer Info */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-16 pt-8 border-t border-navy-700/50"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-navy-300 uppercase tracking-wider mb-3">Architecture</h3>
              <ul className="space-y-2 text-navy-400 text-sm">
                <li>Cache: L1(32KB) → L2(512KB) → L3(8MB)</li>
                <li>Memory: 4KB pages, 64-entry TLB</li>
                <li>I/O: PIO, Interrupt, DMA</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy-300 uppercase tracking-wider mb-3">Precision</h3>
              <ul className="space-y-2 text-navy-400 text-sm">
                <li>Binary32: Fare calculations</li>
                <li>Binary64: Reference comparison</li>
                <li>Integer arithmetic: Currency</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-navy-300 uppercase tracking-wider mb-3">Workloads</h3>
              <ul className="space-y-2 text-navy-400 text-sm">
                <li>100 - 10,000 requests</li>
                <li>Sequential, Random, Hotspot</li>
                <li>Reproducible with seeds</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-navy-700/50 flex flex-col md:flex-row items-center justify-between gap-4 text-navy-500 text-sm">
            <p>RAILCORE X — Computer Architecture Lab Project</p>
            <p className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              System Operational
            </p>
          </div>
        </motion.footer>
      </div>
    </div>
  );
}