import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Proxy request to Python FastAPI Service
    const pyResponse = await fetch('http://127.0.0.1:8000/api/py/enroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employee_id: body.employeeId,
        name: body.name,
        department: body.department,
        email: body.email,
        image: body.image,
      }),
    });

    const data = await pyResponse.json();
    return NextResponse.json(data, { status: pyResponse.status });
  } catch (err: any) {
    console.error('Python Enrollment API Error:', err);
    return NextResponse.json(
      { error: 'Face Registration service unavailable. Ensure Python FastAPI is running on port 8000.' },
      { status: 503 }
    );
  }
}
