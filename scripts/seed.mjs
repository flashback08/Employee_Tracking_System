import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto;`;

await sql`
  CREATE TABLE IF NOT EXISTS employee_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_present BOOLEAN NOT NULL DEFAULT FALSE,
    entry_time TIMESTAMPTZ
  );
`;

await sql`
  CREATE TABLE IF NOT EXISTS unidentified_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    camera_location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'UNRESOLVED'
  );
`;

await sql`
  CREATE OR REPLACE FUNCTION mark_employee_present(p_employee_id TEXT)
  RETURNS TABLE(success BOOLEAN, name TEXT, attendance_id UUID)
  LANGUAGE plpgsql
  AS $$
  BEGIN
    IF EXISTS (SELECT 1 FROM employee_attendance WHERE employee_id = p_employee_id) THEN
      UPDATE employee_attendance
      SET is_present = TRUE,
          entry_time = NOW()
      WHERE employee_id = p_employee_id;

      RETURN QUERY
      SELECT TRUE, ea.name, ea.id
      FROM employee_attendance ea
      WHERE ea.employee_id = p_employee_id;
    ELSE
      RETURN QUERY
      SELECT FALSE, NULL::TEXT, NULL::UUID;
    END IF;
  END;
  $$;
`;

await sql`
  INSERT INTO employee_attendance (employee_id, name, date, is_present, entry_time)
  VALUES
    ('EMP-1001', 'Sarah Chen', CURRENT_DATE, FALSE, NULL),
    ('EMP-1002', 'David Kim', CURRENT_DATE, FALSE, NULL),
    ('EMP-1003', 'Alex Rivera', CURRENT_DATE, FALSE, NULL)
  ON CONFLICT (employee_id) DO NOTHING;
`;

console.log('Seed data inserted successfully.');
