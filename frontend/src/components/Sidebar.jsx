import React from 'react';
import { Link, useLocation, NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Cpu,
  HardDrive,
  Binary,
  Server,
  Zap,
  Database,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Settings,
  Monitor,
  Gauge,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home, description: 'System overview & quick actions' },
  { name: 'Cache Lab', href: '/cache', icon: Cpu, description: 'L1/L2/L3 cache simulation' },
  { name: 'Virtual Memory', href: '/memory', icon: HardDrive, description: 'TLB, page tables, replacement' },
  { name: 'IEEE 754', href: '/floating-point', icon: Binary, description: 'Floating-point precision lab' },
  { name: 'I/O Interface', href: '/io', icon: Server, description: 'PIO, Interrupt, DMA comparison' },
  { name: 'Peak Load', href: '/workload', icon: Zap, description: 'Booking traffic simulation' },
  { name: 'History', href: '/history', icon: Database, description: 'Simulation run history' },
  { name: 'Analytics', href: '/analytics', icon: BarChart3, description: 'Performance analytics' },
];

export function Sidebar({ collapsed = false, onToggle }) {
  const location = useLocation();

  return (
    <motion.aside
      initial={{ width: collapsed ? 72 : 280 }}
      animate={{ width: collapsed ? 72 : 280 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className={`fixed left-0 top-0 z-40 h-screen bg-[#EDE9DF] border-r border-[#D9C9B2] flex flex-col overflow-hidden transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-[280px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between h-16 px-4 bg-[#2E3A2F] border-b border-[#485447]">
        {!collapsed && (
          <Link to="/" className="flex items-center gap-3">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#F8F6EE] tracking-tight">RAILCORE X</h1>
              <p className="text-xs text-[#D9C9B2]">Control Room</p>
            </div>
          </Link>
        )}
        {collapsed && (
         <Link to="/" className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#6B7F5B] mx-auto">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z" />
            </svg>
          </Link>
        )}
        <button
          onClick={onToggle}
          className="flex items-center justify-center w-9 h-9 rounded-lg bg-navy-800/50 hover:bg-navy-700/50 text-navy-300 hover:text-white transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <div key="nav-items" className="space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href ||
                  (item.href === '/analytics' && location.pathname.startsWith('/analytics'));

                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={({ isActive: active }) => `
                      flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group
                     ${active
                        ? 'bg-[#DCE4D5] text-[#2E3A2F] border border-[#C7D2BC]'
                        : 'text-[#485447] hover:text-[#2E3A2F] hover:bg-[#F8F6EE]'
                      }
                    `}
                    title={item.description}
                  >
                    <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200 ${
                        isActive
                          ? 'bg-[#6B7F5B] text-white'
                          : 'bg-[#F8F6EE] text-[#6B7F5B] group-hover:bg-[#DCE4D5]'
                      }`}>
                      <item.icon size={20} className="transition-transform group-hover:scale-110" />
                    </div>
                    <span className="font-medium text-sm whitespace-nowrap">{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
          {collapsed && (
            <div key="nav-items-collapsed" className="space-y-1">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href ||
                  (item.href === '/analytics' && location.pathname.startsWith('/analytics'));

                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={({ isActive: active }) => `
                      flex items-center justify-center w-10 h-10 mx-auto rounded-xl transition-all duration-200 group relative
                      ${active
                        ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/25'
                        : 'text-navy-300 hover:text-white hover:bg-navy-800/50'
                      }
                    `}
                    title={item.name}
                    aria-label={item.name}
                  >
                    <item.icon size={22} className="transition-transform group-hover:scale-110" />
                    <span className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-navy-900 text-xs text-white rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap pointer-events-none z-50">
                      {item.name}
                    </span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-navy-700/50">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <div key="footer">
              <div className="flex items-center gap-3 px-2 py-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-navy-400 font-medium">System Online</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/analytics"
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-navy-800/50 hover:bg-navy-700/50 text-navy-300 hover:text-white transition-colors"
                  title="View Analytics"
                >
                  <Gauge size={16} />
                  <span className="text-xs font-medium">Analytics</span>
                </Link>
                <button
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-navy-800/50 hover:bg-navy-700/50 text-navy-300 hover:text-white transition-colors"
                  title="Settings"
                >
                  <Settings size={16} />
                  <span className="text-xs font-medium">Settings</span>
                </button>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}

export default Sidebar;