import { sql } from '@/lib/db';
import SecurityAlertCard from '@/components/security-alert-card';

export const revalidate = 0;

export default async function ITDashboardPage() {
  const securityLogs = await sql`
    SELECT id, timestamp::text, camera_location, status
    FROM unidentified_logs
    ORDER BY timestamp DESC
    LIMIT 10
  `;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-purple-400">
              IT & DevOps Dashboard
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Alex&apos;s System Health Monitor, Vision API SLAs, & Security Alerts
            </p>
          </div>
          <a
            href="/"
            className="text-xs font-mono px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300"
          >
            ← Back to Camera Scanner
          </a>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
            <span className="text-xs font-mono text-slate-500">POSTGRESQL DB (NEON)</span>
            <div className="text-lg font-bold text-emerald-400 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
              CONNECTED
            </div>
            <p className="text-[11px] text-slate-400 font-mono">TLS 1.3 Active • Encryption at Rest</p>
          </div>

          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
            <span className="text-xs font-mono text-slate-500">ANO CLOUD VISION SLA</span>
            <div className="text-lg font-bold text-slate-100">&lt; 300 ms</div>
            <p className="text-[11px] text-emerald-400 font-mono">100% SLA Compliance Target</p>
          </div>

          <div className="p-5 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
            <span className="text-xs font-mono text-slate-500">ACTIVE CAMERA NODES</span>
            <div className="text-lg font-bold text-slate-100">5 Locations</div>
            <p className="text-[11px] text-slate-400 font-mono">Multi-angle Enrollment Enabled</p>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-slate-200">Security Alert Feed</h2>
            <span className="text-xs font-mono text-purple-400">PRD Edge Case Log</span>
          </div>

          <SecurityAlertCard initialLogs={securityLogs as any} />
        </section>
      </div>
    </main>
  );
}
