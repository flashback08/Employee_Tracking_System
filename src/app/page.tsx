'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

interface ScanResult {
  match: boolean;
  employeeId?: string;
  name?: string;
  confidence?: number;
  message?: string;
}

export default function CameraScannerPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'scan' | 'register'>('scan');

  const [regName, setRegName] = useState('');
  const [regEmpId, setRegEmpId] = useState('');
  const [regDept, setRegDept] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<{ employee_id: string; name: string }[]>([]);
  const [selectedScanEmpId, setSelectedScanEmpId] = useState<string>('');

  const startCamera = async () => {
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStreamActive(true);
      }
    } catch (err: any) {
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = fallbackStream;
          setStreamActive(true);
        }
      } catch (fallbackErr: any) {
        setCameraError('Camera access failed. Check browser site permissions.');
      }
    }
  };

  useEffect(() => {
    startCamera();
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/employees');
        if (res.ok) {
          const data = await res.json();
          setRegisteredUsers(data);
        }
      } catch {
        // Ignore fallback; the scan route can still work without a selector list.
      }
    };

    fetchUsers();
  }, [activeTab]);

  const captureFrame = (): string | null => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (context && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.85);
    }
    return null;
  };

  const handleScanAndClockIn = useCallback(async () => {
    const frame = captureFrame();
    if (!frame) return;

    setIsProcessing(true);
    setLastResult(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/camera/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: frame,
          employeeId: selectedScanEmpId || undefined,
          location: 'Main Gate Kiosk',
        }),
      });

      const data = await res.json();
      setLastResult(data);
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Server communication error during scan.' });
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const frame = captureFrame();
    if (!frame) {
      setStatusMessage({ type: 'error', text: 'Camera feed not ready to capture snapshot.' });
      return;
    }

    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/camera/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          employeeId: regEmpId,
          department: regDept,
          image: frame,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatusMessage({ type: 'success', text: `Registered ${regName} (${regEmpId}) successfully!` });
        setRegName('');
        setRegEmpId('');
        setRegDept('');
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to register user.' });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Network failure during registration.' });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 flex flex-col items-center">
      <canvas ref={canvasRef} className="hidden" />

      <div className="w-full max-w-4xl space-y-6">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-emerald-400">Biometric Kiosk</h1>
            <p className="text-xs text-slate-400">Real-Time Vector Matching & User Enrollment</p>
          </div>
          <div className="flex gap-2">
            <a href="/hr" className="px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800">
              HR Admin →
            </a>
            <a href="/it" className="px-3 py-1.5 text-xs font-mono rounded-lg bg-slate-900 border border-slate-800 text-purple-400 hover:bg-slate-800">
              IT DevOps →
            </a>
          </div>
        </header>

        <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          <button
            onClick={() => { setActiveTab('scan'); setStatusMessage(null); }}
            className={`flex-1 py-2 text-xs font-mono rounded-lg transition ${
              activeTab === 'scan' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mode 1: Clock In
          </button>
          <button
            onClick={() => { setActiveTab('register'); setStatusMessage(null); }}
            className={`flex-1 py-2 text-xs font-mono rounded-lg transition ${
              activeTab === 'register' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mode 2: Register New User
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 flex items-center justify-center">
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />

          {streamActive && (
            <div className="pointer-events-none absolute inset-0 p-6 flex flex-col justify-between">
              <div className="text-[10px] font-mono text-emerald-400 bg-slate-950/70 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/20 self-start">
                LIVE CAMERA READY
              </div>
              <div className="self-center w-60 h-60 border-2 border-dashed border-emerald-500/50 rounded-3xl flex items-center justify-center">
                <span className="text-[10px] font-mono text-emerald-500/60 uppercase tracking-widest">Center Face</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 bg-slate-950/70 px-3 py-1 rounded-lg self-end">
                Mode: {activeTab === 'scan' ? 'RECOGNITION' : 'ENROLLMENT'}
              </div>
            </div>
          )}
        </div>

        {activeTab === 'scan' && (
          <div className="flex flex-col gap-4 bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Facial Recognition Scan</h3>
                <p className="text-xs text-slate-400">Captures snapshot and checks vector against Neon database records.</p>
              </div>
              <button
                onClick={handleScanAndClockIn}
                disabled={!streamActive || isProcessing}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-medium text-sm hover:bg-emerald-400 disabled:opacity-50 transition font-mono whitespace-nowrap"
              >
                {isProcessing ? 'Verifying...' : 'Scan & Clock In'}
              </button>
            </div>

            <div className="w-full sm:max-w-xs">
              <label className="block text-xs font-mono text-slate-400 mb-1">Quick Select User</label>
              <select
                value={selectedScanEmpId}
                onChange={(e) => setSelectedScanEmpId(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="">Auto-Detect Simulation</option>
                {registeredUsers.map((user) => (
                  <option key={user.employee_id} value={user.employee_id}>
                    {user.name} ({user.employee_id})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {activeTab === 'register' && (
          <form onSubmit={handleRegisterUser} className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-4">
            <h3 className="text-sm font-semibold text-slate-200">Register New User Biometrics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Jane Doe"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Employee ID *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. EMP-202"
                  value={regEmpId}
                  onChange={(e) => setRegEmpId(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Department</label>
                <input
                  type="text"
                  placeholder="e.g. Engineering"
                  value={regDept}
                  onChange={(e) => setRegDept(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!streamActive || isProcessing || !regName || !regEmpId}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-medium text-sm hover:bg-emerald-400 disabled:opacity-50 transition font-mono"
            >
              {isProcessing ? 'Storing Biometrics...' : 'Capture Face Snapshot & Register'}
            </button>
          </form>
        )}

        {statusMessage && (
          <div className={`p-4 rounded-xl border ${statusMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            <p className="text-sm font-mono">{statusMessage.text}</p>
          </div>
        )}

        {lastResult && (
          <div className={`p-6 rounded-2xl border ${lastResult.match ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            {lastResult.match ? (
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-mono">
                  ✓ BIOMETRIC MATCH VERIFIED
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Welcome, {lastResult.name}! 👋
                </h2>
                <p className="text-sm text-slate-300">
                  Employee ID: <span className="font-mono font-bold text-emerald-400">{lastResult.employeeId}</span> • You have been clocked in successfully.
                </p>
                {lastResult.confidence && (
                  <p className="text-xs font-mono text-slate-500">
                    Database Match Confidence: {(lastResult.confidence * 100).toFixed(1)}%
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm font-mono">{lastResult.message}</p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
