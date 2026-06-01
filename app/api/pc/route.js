import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import PCSession from '@/lib/models/PCSession';
import ActivityLog from '@/lib/models/ActivityLog';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Default seed for PCs if empty
    const pcCount = await PCSession.countDocuments();
    if (pcCount === 0) {
      const defaultPCs = [
        { pcNumber: 'PC-1', status: 'idle', activeWork: '', operatorName: '' },
        { pcNumber: 'PC-2', status: 'idle', activeWork: '', operatorName: '' },
        { pcNumber: 'PC-3', status: 'idle', activeWork: '', operatorName: '' },
        { pcNumber: 'PC-4', status: 'idle', activeWork: '', operatorName: '' },
        { pcNumber: 'PC-5', status: 'idle', activeWork: '', operatorName: '' },
      ];
      await PCSession.insertMany(defaultPCs);
    }

    const sessions = await PCSession.find().sort({ pcNumber: 1 });
    return NextResponse.json({ success: true, sessions });
  } catch (error) {
    console.error('Fetch PC sessions error:', error);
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

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const { pcNumber, status, activeWork, operatorName } = body;

    if (!pcNumber) {
      return NextResponse.json({ error: 'PC number is required' }, { status: 400 });
    }

    const finalStatus = status || 'idle';
    const finalActiveWork = finalStatus === 'idle' ? '' : (activeWork || '');
    const finalOperatorName = finalStatus === 'idle' ? '' : (operatorName || decoded.name || decoded.username);

    const session = await PCSession.findOneAndUpdate(
      { pcNumber },
      {
        status: finalStatus,
        activeWork: finalActiveWork,
        operatorName: finalOperatorName,
        lastActive: new Date(),
      },
      { new: true, upsert: true }
    );

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'UPDATE_PC_STATUS',
        details: `Updated ${pcNumber} status to ${finalStatus.toUpperCase()} (${finalStatus === 'working' ? finalActiveWork : 'Idle'})`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Socket broadcast
    if (global.io) {
      global.io.emit('pc-status-changed', {
        pcNumber,
        status: finalStatus,
        activeWork: finalActiveWork,
        operatorName: finalOperatorName,
      });
    }

    return NextResponse.json({ success: true, session });
  } catch (error) {
    console.error('Update PC session error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
