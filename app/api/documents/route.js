import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Document from '@/lib/models/Document';
import ActivityLog from '@/lib/models/ActivityLog';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const search = searchParams.get('search');
    const tag = searchParams.get('tag');

    let query = {};
    if (customerId) query.customerId = customerId;
    if (tag) query.tags = tag;
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const documents = await Document.find(query).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, documents });
  } catch (error) {
    console.error('Fetch documents error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!tokenCookie || !decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const { customerId, name, fileUrl, cloudinaryId, fileType, size, tags } = body;

    if (!customerId || !name || !fileUrl) {
      return NextResponse.json({ error: 'Customer ID, document name, and file URL are required' }, { status: 400 });
    }

    const document = new Document({
      customerId,
      name,
      fileUrl,
      cloudinaryId: cloudinaryId || 'local_mock',
      fileType: fileType || 'application/pdf',
      size: Number(size) || 0,
      tags: tags || [],
    });

    await document.save();

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'UPLOAD_DOCUMENT',
        details: `Uploaded document "${name}" into customer vault`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'document-uploaded' });
    }

    return NextResponse.json({ success: true, document }, { status: 201 });
  } catch (error) {
    console.error('Save document error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
