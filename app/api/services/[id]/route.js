import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Service from '@/lib/models/Service';
import ActivityLog from '@/lib/models/ActivityLog';
import { verifyToken } from '@/lib/auth';

export async function PUT(request, { params }) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded || (decoded.role !== 'super_admin' && decoded.role !== 'admin' && decoded.role !== 'manager')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const service = await Service.findByIdAndUpdate(id, body, { new: true });
    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'UPDATE_SERVICE',
        details: `Updated catalog service "${service.name}" details`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'services-updated' });
    }

    return NextResponse.json({ success: true, service });
  } catch (error) {
    console.error('Update service error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded || decoded.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized. Only Super Admin can delete services' }, { status: 401 });
    }

    const { id } = await params;
    const service = await Service.findByIdAndUpdate(id, { active: false }, { new: true });
    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 });
    }

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'DELETE_SERVICE',
        details: `Archived/deleted catalog service "${service.name}"`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'services-updated' });
    }

    return NextResponse.json({ success: true, message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Delete service error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
