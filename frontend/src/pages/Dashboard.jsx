import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const ModuleCard = ({ title, description, icon, href, color }) => (
  <Link
    to={href}
    className="group relative block rounded-xl bg-secondary/50 backdrop-blur-sm border border-primary/20 p-6 hover:border-primary/40 transition-all duration-300"
  >
    <div className={`absolute inset-0 rounded-xl bg-gradient-to-r ${color} opacity-5 group-hover:opacity-10 transition-opacity`}/>
    <div className="relative z-10">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="text-xl font-bold text-primary mb-2">{title}</h3>
      <p className="text-gray-400">{description}</p>
    </div>
  </Link>
);

function Dashboard() {
  const modules = [
    {
      title: "Cache Hierarchy",
      description: "L1/L2/L3 cache simulation with FIFO and LRU replacement policies",
      icon: "🧠",
      href: "/cache",
      color: "from-blue-500/20 to-cyan-500/20"
    },
    {
      title: "Virtual Memory",
      description: "Page tables, TLB simulation, and page replacement algorithms",
      icon: "💾",
      href: "/memory",
      color: "from-green-500/20 to-emerald-500/20"
    },
    {
      title: "IEEE 754 Floating Point",
      description: "Single and double precision calculations for fare computation",
      icon: "🔢",
      href: "/floating-point",
      color: "from-amber-500/20 to-orange-500/20"
    },
    {
      title: "I/O Interface",
      description: "Programmed I/O, Interrupt-driven, and DMA simulation",
      icon: "🔄",
      href: "/io",
      color: "from-purple-500/20 to-pink-500/20"
    },
    {
      title: "Peak Load Simulator",
      description: "Simulate 100-10000 booking requests with various access patterns",
      icon: "⚡",
      href: "/workload",
      color: "from-red-500/20 to-rose-500/20"
    }
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="p-6 lg:p-8"
      >
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-transparent mb-2">
              RAILCORE X
            </h1>
            <p className="text-gray-400">Railway Server Digital Twin & Memory Intelligence Platform</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((module, index) => (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <ModuleCard {...module} />
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default Dashboard;