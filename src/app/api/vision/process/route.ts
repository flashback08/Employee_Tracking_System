import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { VisionRequestPayload, VisionProcessingResult } from '@/types';

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body: VisionRequestPayload = await req.json();
    const results: VisionProcessingResult[] = [];

    for (const face of body.detectedFaces) {
      // 1. Poor Lighting (< 20 Lux)
      if (face.lightLevelLux < 20) {
        results.push({
          status: 'WARNING',
          action: 'ACTIVATE_IR_SENSOR',
          message: 'Lighting low. Activating IR sensor. Step closer.'
        });
        continue;
      }

      // 2. Liveness Check Failure
      if (!face.livenessPassed) {
        results.push({
          status: 'REJECTED',
          action: 'SPOOF_DETECTED',
          message: 'Liveness verification failed.'
        });
        continue;
      }

      // 3. Obstructed Face or Match Score < 70%
      if (face.isObstructed || face.matchScore < 0.70) {
        results.push({
          status: 'WARNING',
          action: 'PROMPT_USER',
          message: 'Please remove eye-wear or face mask.'
        });
        continue;
      }

      // 4. Unknown Face -> Log Unidentified Visitor
      if (!face.matchedEmployeeId) {
        await sql`
          INSERT INTO unidentified_logs (camera_location, status)
          VALUES (${body.cameraLocation}, 'UNRESOLVED')
        `;

        results.push({
          status: 'ALERT',
          action: 'NOTIFY_SECURITY',
          message: 'Unidentified face logged. Security alerted.'
        });
        continue;
      }

      // 5. Atomic Update via Stored Database Function
      const dbResult = await sql`
        SELECT * FROM mark_employee_present(${face.matchedEmployeeId})
      `;

      if (dbResult.length > 0 && dbResult[0].success) {
        results.push({
          status: 'SUCCESS',
          employeeId: face.matchedEmployeeId,
          name: dbResult[0].name,
          attendanceId: dbResult[0].attendance_id
        });
      } else {
        results.push({
          status: 'ERROR',
          message: `Employee ID ${face.matchedEmployeeId} not found in database.`
        });
      }
    }

    const duration = Date.now() - startTime;

    // SLA Check: PRD requires response < 300ms
    return NextResponse.json({
      executionTimeMs: duration,
      slaPassed: duration < 300,
      results
    });

  } catch (err: any) {
    return NextResponse.json(
      {
        error: 'Database connection offline. Store logs in local cache.',
        details: err.message
      },
      { status: 503 }
    );
  }
}
