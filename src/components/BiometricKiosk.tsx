'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, ShieldCheck, UserPlus, ScanLine, RefreshCw, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';

export default function BiometricKiosk() {
  const [mode, setMode] = useState<'scan' | 'register'>('scan');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [formData, setFormData] = useState({ employeeId: '', name: '', department: 'Engineering' });

  // Placeholder camera activation simulation
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error("Camera access denied or unavailable", err);
      }
    }
    startCamera();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-6 font-sans relative overflow-hidden selection:bg-indigo-500 selection:text-white">
      
      {/* Background Decorative Gradients */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="w-full max-w-5xl flex items-center justify-between py-4 px-6 rounded-2xl bg-slate-900/40 backdrop-blur-xl border border-white/10 shadow-2xl z-10">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              AURA BIOMETRICS <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">v2.4</span>
            </h1>
            <p className="text-xs text-slate-400">Enterprise AI Attendance Verification</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-950/60 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => { setMode('scan'); setScanResult(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              mode === 'scan' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ScanLine className="w-4 h-4" /> Live Scan
          </button>
          <button
            onClick={() => { setMode('register'); setScanResult(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              mode === 'register' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Enroll User
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-5xl my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 z-10 items-center py-6">
        
        {/* Left Column: Camera Viewport */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full aspect-video rounded-3xl overflow-hidden bg-slate-900 border border-white/10 shadow-2xl group">
            
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />

            {/* Futuristic HUD Scanning Reticle Overlay */}
            <div className="absolute inset-0 pointer-events-none border-2 border-indigo-500/20 rounded-3xl m-3 flex flex-col justify-between p-4">
              <div className="flex justify-between items-center">
                <div className="w-6 h-6 border-t-2 border-l-2 border-indigo-400 rounded-tl" />
                <div className="flex items-center gap-2 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-[10px] font-mono text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> SYSTEM READY
                </div>
                <div className="w-6 h-6 border-t-2 border-r-2 border-indigo-400 rounded-tr" />
              </div>

              {/* Animated Scan Bar when processing */}
              {isScanning && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-indigo-400 to-transparent animate-pulse shadow-[0_0_15px_#818cf8]" />
              )}

              <div className="flex justify-between">
                <div className="w-6 h-6 border-b-2 border-l-2 border-indigo-400 rounded-bl" />
                <div className="w-6 h-6 border-b-2 border-r-2 border-indigo-400 rounded-br" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interaction Panel */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="p-8 rounded-3xl bg-slate-900/50 backdrop-blur-xl border border-white/10 shadow-2xl flex flex-col gap-6">
            
            {mode === 'scan' ? (
              <>
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-400" /> Automated Verification
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">
                    Position your face within the reticle to log your daily attendance.
                  </p>
                </div>

                {/* Scan Action Button */}
                <button
                  onClick={() => setIsScanning(!isScanning)}
                  disabled={isScanning}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" /> Extracting 128D Vector...
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" /> Scan & Clock-In
                    </>
                  )}
                </button>

                {/* Simulated Verification Result Card */}
                {scanResult && (
                  <div className={`p-4 rounded-2xl border transition-all ${
                    scanResult.match 
                      ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200' 
                      : 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                  }`}>
                    <div className="flex items-start gap-3">
                      {scanResult.match ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <h4 className="font-semibold text-sm">{scanResult.message}</h4>
                        {scanResult.match && (
                          <p className="text-xs text-emerald-400/80 mt-1 font-mono">
                            Match Confidence: {scanResult.confidence * 100}%
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Enrollment Mode Form */
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white">New User Registration</h2>
                  <p className="text-sm text-slate-400 mt-1">Capture biometric profile to initialize access.</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Employee ID</label>
                    <input
                      type="text"
                      placeholder="e.g. EMP-9042"
                      value={formData.employeeId}
                      onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                      className="w-full mt-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-sm transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Sarah Connor"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full mt-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-sm transition-all"
                    />
                  </div>
                </div>

                <button
                  className="w-full mt-2 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <UserPlus className="w-5 h-5" /> Enroll Biometrics
                </button>
              </div>
            )}

          </div>
        </div>
      </main>

      {/* Footer Status */}
      <footer className="w-full max-w-5xl flex justify-between items-center text-xs text-slate-500 z-10 border-t border-white/5 pt-4">
        <p>Powered by Python OpenCV + Neon PostgreSQL pgvector</p>
        <p className="font-mono">Server Status: <span className="text-emerald-400">● 8000 PORT ACTIVE</span></p>
      </footer>
    </div>
  );
}
