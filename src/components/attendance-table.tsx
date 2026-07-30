'use client';

import { useState } from 'react';

interface AttendanceRow {
  id: string;
  employee_id: string;
  name: string;
  date: string;
  is_present: boolean;
  entry_time: string | null;
}

export default function AttendanceTable({ initialData }: { initialData: AttendanceRow[] }) {
  const [records, setRecords] = useState<AttendanceRow[]>(initialData);
  const [editingRecord, setEditingRecord] = useState<AttendanceRow | null>(null);
  const [reasonCode, setReasonCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleManualOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecord || !reasonCode) return;

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/hr/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendanceId: editingRecord.id,
          newStatus: !editingRecord.is_present,
          reasonCode,
          modifiedBy: 'David (HR Admin)',
        }),
      });

      if (res.ok) {
        setRecords((prev) =>
          prev.map((r) =>
            r.id === editingRecord.id
              ? { ...r, is_present: !r.is_present, entry_time: !r.is_present ? new Date().toISOString() : r.entry_time }
              : r
          )
        );
        setEditingRecord(null);
        setReasonCode('');
      }
    } catch (err) {
      console.error('Failed to update record:', err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="border-b border-slate-800 bg-slate-950 text-xs font-mono text-slate-400 uppercase">
            <tr>
              <th className="px-6 py-4">Employee ID</th>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Entry Time</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {records.map((row) => (
              <tr key={row.id} className="hover:bg-slate-800/40 transition">
                <td className="px-6 py-4 font-mono text-slate-200">{row.employee_id}</td>
                <td className="px-6 py-4 font-medium text-slate-100">{row.name}</td>
                <td className="px-6 py-4 font-mono text-slate-400">{row.date}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      row.is_present
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${row.is_present ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                    {row.is_present ? 'Present' : 'Absent'}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-slate-400">
                  {row.entry_time ? new Date(row.entry_time).toLocaleTimeString() : '--:--'}
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => setEditingRecord(row)}
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
                  >
                    Override Status
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-100">Manual Attendance Override</h3>
            <p className="text-xs text-slate-400">
              Per PRD compliance rules, all manual changes by HR must be recorded in the audit log with a reason code.
            </p>

            <form onSubmit={handleManualOverride} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">Employee</label>
                <input
                  disabled
                  value={`${editingRecord.name} (${editingRecord.employee_id})`}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">New Status</label>
                <input
                  disabled
                  value={editingRecord.is_present ? 'Change to ABSENT' : 'Change to PRESENT'}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">Audit Reason Code *</label>
                <select
                  required
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Select reason...</option>
                  <option value="REASON_CAMERA_HARDWARE_FAILURE">Camera Hardware Failure</option>
                  <option value="REASON_APPROVED_REMOTE_WORK">Approved Remote Work</option>
                  <option value="REASON_MEDICAL_LEAVE">Medical Leave Exception</option>
                  <option value="REASON_MANUAL_VERIFICATION">Manual Verification Completed</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="w-1/2 rounded-lg border border-slate-800 px-4 py-2 text-sm text-slate-400 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !reasonCode}
                  className="w-1/2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Audit Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
