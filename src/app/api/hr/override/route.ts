import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { attendanceId, newStatus, reasonCode, modifiedBy } = await req.json();

    const current = await sql`
      SELECT is_present FROM employee_attendance WHERE id = ${attendanceId}
    `;

    if (current.length === 0) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    const oldValue = current[0].is_present ? 'TRUE' : 'FALSE';
    const newValue = newStatus ? 'TRUE' : 'FALSE';

    await sql`
      INSERT INTO attendance_audit_logs (
        attendance_id, modified_by, field_changed, old_value, new_value, reason_code
      ) VALUES (
        ${attendanceId}, ${modifiedBy}, 'is_present', ${oldValue}, ${newValue}, ${reasonCode}
      )
    `;

    await sql`
      UPDATE employee_attendance
      SET is_present = ${newStatus},
          entry_time = ${newStatus ? new Date().toISOString() : null}
      WHERE id = ${attendanceId}
    `;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
