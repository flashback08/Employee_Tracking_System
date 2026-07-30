import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const users = await sql`
      SELECT employee_id, name
      FROM employees
      ORDER BY name ASC
    `;

    return NextResponse.json(users);
  } catch (error: any) {
    console.error('Employees API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
