import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import ActivityLog from '@/lib/models/ActivityLog';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded || (decoded.role !== 'super_admin' && decoded.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permissions required.' }, { status: 401 });
    }

    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(50);
    return NextResponse.json({ success: true, logs });
  } catch (error) {
    console.error('Fetch activity logs error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, details } = await request.json();

    const log = new ActivityLog({
      userId: decoded.userId,
      username: decoded.username,
      action: action || 'UNKNOWN_ACTION',
      details: details || '',
      ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    await log.save();
    return NextResponse.json({ success: true, log });
  } catch (error) {
    console.error('Write log error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
