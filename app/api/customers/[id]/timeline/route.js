import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Invoice from '@/lib/models/Invoice';
import { verifyToken } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 });
    }

    const invoices = await Invoice.find({ customerId: id }).sort({ createdAt: -1 });

    const timeline = invoices.map(inv => ({
      invoiceId: inv._id,
      invoiceNumber: inv.invoiceNumber,
      total: inv.total,
      paymentMethod: inv.paymentMethod,
      date: inv.createdAt,
      items: inv.items.map(item => ({
        name: item.name,
        charges: item.charges,
        qty: item.qty
      }))
    }));

    return NextResponse.json({ success: true, timeline });
  } catch (error) {
    console.error('Fetch customer timeline error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
