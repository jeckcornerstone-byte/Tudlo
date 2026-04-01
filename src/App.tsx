/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import ARView from './components/ARView';
import { DEFAULT_MAP } from './navigation/MapData';
import { Navigation, QrCode, Smartphone, Map as MapIcon, ChevronRight, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [started, setStarted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  if (started) {
    return <ARView map={DEFAULT_MAP} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-blue-500/30 overflow-x-hidden">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full" />
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[30%] bg-indigo-600/10 blur-[100px] rounded-full" />
        <div className="absolute -bottom-[10%] left-[20%] w-[50%] h-[50%] bg-blue-900/10 blur-[150px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-lg mx-auto px-6 pt-20 pb-12 flex flex-col min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-2xl shadow-blue-500/20 mb-8">
            <Navigation className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60">
            NaviAR
          </h1>
          <p className="text-lg text-slate-400 font-medium leading-relaxed">
            Next-gen indoor navigation using WebAR. <br />
            No apps. No GPS. Just your browser.
          </p>
        </motion.div>

        <div className="space-y-4 mb-12">
          <FeatureItem
            icon={<QrCode className="w-5 h-5" />}
            title="Marker Localization"
            description="Scan QR codes at key locations to instantly sync your position."
            delay={0.1}
          />
          <FeatureItem
            icon={<Smartphone className="w-5 h-5" />}
            title="Augmented Reality"
            description="Follow 3D arrows overlaid on your camera feed to reach your destination."
            delay={0.2}
          />
          <FeatureItem
            icon={<MapIcon className="w-5 h-5" />}
            title="Custom Maps"
            description="Easily modify nodes and edges in the code to map any building."
            delay={0.3}
          />
        </div>

        <div className="mt-auto space-y-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setStarted(true)}
            className="w-full py-5 rounded-2xl bg-white text-slate-950 font-bold text-lg flex items-center justify-center gap-3 shadow-xl shadow-white/5 transition-all"
          >
            Launch Navigation
            <ChevronRight className="w-5 h-5" />
          </motion.button>

          <button
            onClick={() => setShowHelp(true)}
            className="w-full py-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-slate-400 font-semibold flex items-center justify-center gap-2 hover:bg-slate-900 transition-all"
          >
            <Info className="w-5 h-5" />
            How to use
          </button>
        </div>

        <footer className="mt-12 text-center text-slate-600 text-sm font-medium">
          Powered by Three.js & WebXR
        </footer>
      </main>

      {/* Help Modal */}
      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl p-8 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <Info className="w-6 h-6 text-blue-500" />
                Setup Guide
              </h2>
              
              <div className="space-y-6 text-slate-300 leading-relaxed">
                <div>
                  <h3 className="font-bold text-white mb-2">1. Print QR Codes</h3>
                  <p className="text-sm">Generate QR codes containing the Node IDs defined in <code className="text-blue-400">MapData.ts</code> (e.g., "entrance", "office_a").</p>
                </div>
                <div>
                  <h3 className="font-bold text-white mb-2">2. Place Markers</h3>
                  <p className="text-sm">Stick these QR codes at the corresponding physical locations in your building.</p>
                </div>
                <div>
                  <h3 className="font-bold text-white mb-2">3. Scan & Go</h3>
                  <p className="text-sm">Open this app, scan a marker to localize, select your destination, and follow the 3D arrow.</p>
                </div>
              </div>

              <button
                onClick={() => setShowHelp(false)}
                className="w-full mt-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all"
              >
                Got it!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FeatureItem({ icon, title, description, delay }: { icon: React.ReactNode, title: string, description: string, delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="flex gap-4 p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50"
    >
      <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 flex-shrink-0">
        {icon}
      </div>
      <div>
        <h3 className="font-bold text-slate-200 mb-1">{title}</h3>
        <p className="text-sm text-slate-500 leading-snug">{description}</p>
      </div>
    </motion.div>
  );
}
