import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Invoice from '@/lib/models/Invoice';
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
    const paymentStatus = searchParams.get('paymentStatus') || '';
    const limit = parseInt(searchParams.get('limit') || '50') || 50;

    let query = {};
    if (search) {
      query = {
        $or: [
          { invoiceNumber: { $regex: search, $options: 'i' } },
          { customerName: { $regex: search, $options: 'i' } },
          { customerMobile: { $regex: search, $options: 'i' } },
        ],
      };
    }
    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    return NextResponse.json({ success: true, invoices });
  } catch (error) {
    console.error('Fetch invoices error:', error);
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

    const {
      customerId,
      customerName,
      customerMobile,
      items,
      paymentMethod,
      paymentStatus,
    } = body;

    if (!customerName || !customerMobile || !items || items.length === 0) {
      return NextResponse.json({ error: 'Customer details and bill items are required' }, { status: 400 });
    }

    // Calculate subtotal, tax, and total
    let subtotal = 0;
    let tax = 0;
    const invoiceItems = items.map((item) => {
      const charges = Number(item.charges) || 0;
      const qty = Number(item.qty) || 1;
      const itemTax = Number(item.tax) || 0;
      subtotal += charges * qty;
      tax += itemTax * qty;
      return {
        serviceId: item.serviceId || null,
        name: item.name,
        qty,
        charges,
        tax: itemTax,
      };
    });

    const total = subtotal + tax;

    // Generate Invoice Number: INV-YYYYMMDD-XXXX
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${yyyy}${mm}${dd}-${rand}`;

    // Link customer if ID is present or find/create if missing
    let finalCustomerId = customerId;
    if (!finalCustomerId) {
      const existing = await Customer.findOne({ mobile: customerMobile });
      if (existing) {
        finalCustomerId = existing._id;
      } else {
        const newCust = new Customer({
          name: customerName,
          mobile: customerMobile,
        });
        await newCust.save();
        finalCustomerId = newCust._id;
      }
    }

    const invoice = new Invoice({
      invoiceNumber,
      customerId: finalCustomerId,
      customerName,
      customerMobile,
      items: invoiceItems,
      subtotal,
      tax,
      total,
      paymentMethod: paymentMethod || 'cash',
      paymentStatus: paymentStatus || 'paid',
      operatorId: decoded.userId,
    });

    await invoice.save();

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'GENERATE_INVOICE',
        details: `Generated invoice ${invoiceNumber} for ${customerName} (total ₹${total})`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save log:', logErr);
    }

    // 2. Alert Logging
    try {
      const notif = new Notification({
        title: 'New Invoice Generated',
        message: `${customerName} billed ₹${total}. Status: ${paymentStatus.toUpperCase()}`,
        type: 'revenue',
      });
      await notif.save();
    } catch (notifErr) {
      console.error('Failed to save notification:', notifErr);
    }

    // 3. Socket broadcast
    if (global.io) {
      global.io.emit('sync-action-receive', { actionType: 'billing-updated' });
      global.io.emit('notification-received', {
        title: 'New Invoice Generated',
        message: `${customerName} billed ₹${total}. Status: ${paymentStatus.toUpperCase()}`,
        type: 'revenue',
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, invoice }, { status: 201 });
  } catch (error) {
    console.error('Create invoice error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
