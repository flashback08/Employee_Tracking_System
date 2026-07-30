'use client';

import { useState } from 'react';

interface UnidentifiedLog {
  id: string;
  timestamp: string;
  camera_location: string;
  status: 'UNRESOLVED' | 'DISMISSED' | 'REVIEWED';
}

export default function SecurityAlertCard({ initialLogs }: { initialLogs: UnidentifiedLog[] }) {
  const [logs, setLogs] = useState<UnidentifiedLog[]>(initialLogs);

  async function updateStatus(id: string, newStatus: 'DISMISSED' | 'REVIEWED') {
    try {
      const res = await fetch('/api/it/security-resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId: id, status: newStatus }),
      });

      if (res.ok) {
        setLogs((prev) => prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item)));
      }
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  }

  return (
    <div className="space-y-3">
      {logs.length === 0 ? (
        <div className="p-6 text-center border border-slate-800 bg-slate-900 rounded-xl text-slate-500 text-sm">
          No active security alerts. All camera feeds are clear.
        </div>
      ) : (
        logs.map((log) => (
          <div
            key={log.id}
            className={`p-4 rounded-xl border flex items-center justify-between transition ${
              log.status === 'UNRESOLVED'
                ? 'border-purple-500/30 bg-purple-500/5'
                : 'border-slate-800 bg-slate-900/50 opacity-60'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-purple-400">
                  UNIDENTIFIED VISITOR DETECTED
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {log.status}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-mono">Location: {log.camera_location}</p>
              <p className="text-[11px] text-slate-500 font-mono">
                {new Date(log.timestamp).toLocaleString()}
              </p>
            </div>

            {log.status === 'UNRESOLVED' && (
              <div className="flex gap-2">
                <button
                  onClick={() => updateStatus(log.id, 'DISMISSED')}
                  className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => updateStatus(log.id, 'REVIEWED')}
                  className="px-3 py-1.5 text-xs font-mono rounded-lg bg-purple-600 text-white hover:bg-purple-500"
                >
                  Mark Reviewed
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
