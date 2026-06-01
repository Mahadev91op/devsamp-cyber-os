import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Task from '@/lib/models/Task';
import ActivityLog from '@/lib/models/ActivityLog';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = {};
    if (status) query.status = status;

    const tasks = await Task.find(query).sort({ dueDate: 1, createdAt: -1 }).populate('assigneeId', 'name username');
    return NextResponse.json({ success: true, tasks });
  } catch (error) {
    console.error('Fetch tasks error:', error);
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

    const { title, description, priority, assigneeId, dueDate } = body;

    if (!title) {
      return NextResponse.json({ error: 'Task title is required' }, { status: 400 });
    }

    const task = new Task({
      title,
      description: description || '',
      priority: priority || 'medium',
      assigneeId: assigneeId || decoded.userId,
      dueDate: dueDate ? new Date(dueDate) : null,
      status: 'pending',
    });

    await task.save();

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'CREATE_TASK',
        details: `Logged new pipeline task: "${title}"`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Alert Logging
    try {
      const notif = new Notification({
        title: 'New Task Logged',
        message: `Task "${title}" logged in queue.`,
        type: 'task',
      });
      await notif.save();
    } catch (notifErr) {
      console.error('Failed to save notification:', notifErr);
    }

    // 3. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'task-created' });
      global.io.emit('notification-received', {
        title: 'New Task Logged',
        message: `Task "${title}" logged in queue.`,
        type: 'task',
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, task }, { status: 201 });
  } catch (error) {
    console.error('Create task error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
