import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from 'lucide-react';

function IEEE754() {
  const [fare, setFare] = useState(150.00);
  const [tax, setTax] = useState(18.0);
  const [reservation, setReservation] = useState(25.00);

  const calculateTotal = () => {
    const taxAmount = fare * (tax / 100);
    return fare + taxAmount + reservation;
  };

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
          <p className="text-gray-400">Fare calculation with single and double precision</p>
        </motion.div>

        <div className="bg-secondary/50 rounded-xl border border-primary/20 p-6">
          <h2 className="text-xl font-semibold text-primary mb-4">Fare Calculator</h2>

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
        </div>
      </div>
    </motion.div>
  );
}

export default IEEE754;