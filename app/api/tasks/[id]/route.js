import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Task from '@/lib/models/Task';
import ActivityLog from '@/lib/models/ActivityLog';
import Notification from '@/lib/models/Notification';
import { verifyToken } from '@/lib/auth';

export async function PUT(request, { params }) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!tokenCookie || !decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const task = await Task.findByIdAndUpdate(id, body, { new: true }).populate('assigneeId', 'name username');
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'UPDATE_TASK',
        details: `Updated task "${task.title}" to status: ${task.status.toUpperCase()}`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Alert Logging
    try {
      const notif = new Notification({
        title: 'Task Updated',
        message: `Task "${task.title}" was moved to ${task.status.replace('_', ' ').toUpperCase()}.`,
        type: 'task',
      });
      await notif.save();
    } catch (notifErr) {
      console.error('Failed to save notification:', notifErr);
    }

    // 3. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'task-moved' });
      global.io.emit('notification-received', {
        title: 'Task Updated',
        message: `Task "${task.title}" was moved to ${task.status.replace('_', ' ').toUpperCase()}.`,
        type: 'task',
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, task });
  } catch (error) {
    console.error('Update task error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded || (decoded.role !== 'super_admin' && decoded.role !== 'admin' && decoded.role !== 'manager')) {
      return NextResponse.json({ error: 'Unauthorized. Manager permissions required.' }, { status: 401 });
    }

    const { id } = await params;
    const task = await Task.findByIdAndDelete(id);
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'DELETE_TASK',
        details: `Deleted task "${task.title}"`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'task-deleted' });
    }

    return NextResponse.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
