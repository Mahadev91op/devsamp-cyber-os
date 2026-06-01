import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Customer from '@/lib/models/Customer';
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
    const search = searchParams.get('search') || '';
    const mobile = searchParams.get('mobile') || '';

    let query = {};
    if (mobile) {
      query.mobile = mobile;
    } else if (search) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { mobile: { $regex: search, $options: 'i' } },
          { aadhaarNumber: { $regex: search, $options: 'i' } },
        ],
      };
    }

    const customers = await Customer.find(query).sort({ updatedAt: -1 }).limit(20);
    return NextResponse.json({ success: true, customers });
  } catch (error) {
    console.error('Fetch customers error:', error);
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

    const { name, mobile, email, address, aadhaarNumber, notes } = body;

    if (!name || !mobile) {
      return NextResponse.json({ error: 'Name and mobile number are required' }, { status: 400 });
    }

    // Repeat customer detection
    const existingCustomer = await Customer.findOne({ mobile });
    if (existingCustomer) {
      return NextResponse.json(
        { error: 'Customer with this mobile number already exists', customer: existingCustomer },
        { status: 409 }
      );
    }

    const customer = new Customer({
      name,
      mobile,
      email: email || '',
      address: address || '',
      aadhaarNumber: aadhaarNumber || '',
      notes: notes || '',
    });

    await customer.save();

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'CREATE_CUSTOMER',
        details: `Registered new customer: ${name} (${mobile})`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Alert Logging
    try {
      const notif = new Notification({
        title: 'New Customer Registered',
        message: `${name} (${mobile}) registered successfully.`,
        type: 'customer',
      });
      await notif.save();
    } catch (notifErr) {
      console.error('Failed to save notification:', notifErr);
    }

    // 3. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'customer-added' });
      global.io.emit('notification-received', {
        title: 'New Customer Registered',
        message: `${name} (${mobile}) registered successfully.`,
        type: 'customer',
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, customer }, { status: 201 });
  } catch (error) {
    console.error('Create customer error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
