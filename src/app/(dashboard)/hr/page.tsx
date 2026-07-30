import { sql } from '@/lib/db';
import AttendanceTable from '@/components/attendance-table';

export const revalidate = 0;

export default async function HRDashboardPage() {
  const attendanceRecords = await sql`
    SELECT id, employee_id, name, date::text, is_present, entry_time::text
    FROM employee_attendance
    WHERE date = CURRENT_DATE
    ORDER BY entry_time DESC NULLS LAST
  `;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-emerald-400">
              HR Administration Portal
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              David&apos;s Tamper-Proof Attendance Logs &amp; Compliance Audit Trail
            </p>
          </div>
          <a
            href="/"
            className="text-xs font-mono px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300"
          >
            ← Back to Camera Scanner
          </a>
        </header>

        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-slate-200">Daily Attendance Table</h2>
            <span className="text-xs font-mono text-slate-500">Live Database Synced</span>
          </div>

          <AttendanceTable initialData={attendanceRecords as any} />
        </section>
      </div>
    </main>
  );
}
