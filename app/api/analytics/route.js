import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Invoice from '@/lib/models/Invoice';
import Customer from '@/lib/models/Customer';
import Task from '@/lib/models/Task';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const startOfWeek = new Date();
    const dayOfWeek = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    // 1. Calculate revenues
    const todayInvoices = await Invoice.find({ createdAt: { $gte: startOfToday } });
    const todayRevenue = todayInvoices.reduce((sum, inv) => sum + inv.total, 0);

    const monthInvoices = await Invoice.find({ createdAt: { $gte: startOfMonth } });
    const monthRevenue = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);

    // 2. Count Customers
    const totalCustomers = await Customer.countDocuments();
    const activeCustomersLast30Days = await Invoice.distinct('customerId', {
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    });
    const activeCustomers = activeCustomersLast30Days.length;

    // 3. Tasks count
    const pendingTasks = await Task.countDocuments({ status: { $ne: 'completed' } });
    const completedTasks = await Task.countDocuments({ status: 'completed' });

    // 4. Print / Scan / Lamination Count (from invoices)
    let printCount = 0;
    let scanCount = 0;
    let xeroxCount = 0;
    let laminationCount = 0;

    monthInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        const name = item.name.toLowerCase();
        const qty = item.qty || 1;
        if (name.includes('print')) {
          printCount += qty;
        } else if (name.includes('scan')) {
          scanCount += qty;
        } else if (name.includes('xerox') || name.includes('photocopy')) {
          xeroxCount += qty;
        } else if (name.includes('lamination')) {
          laminationCount += qty;
        }
      });
    });

    // 5. Build charts data for the last 7 days
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      
      const dayStart = new Date(d);
      dayStart.setHours(0,0,0,0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23,59,59,999);

      const dayInvs = await Invoice.find({ createdAt: { $gte: dayStart, $lte: dayEnd } });
      const rev = dayInvs.reduce((sum, inv) => sum + inv.total, 0);
      const count = dayInvs.length;

      last7Days.push({
        day: dayName,
        revenue: rev,
        transactions: count,
      });
    }

    // Category breakdown
    const serviceCategoryBreakdown = {
      government: 0,
      travel: 0,
      education: 0,
      utility: 0,
      print_center: 0,
      custom: 0,
    };

    monthInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        const name = item.name.toLowerCase();
        const cost = (item.charges * item.qty) + (item.tax * item.qty);
        if (name.includes('print') || name.includes('scan') || name.includes('xerox') || name.includes('lamination')) {
          serviceCategoryBreakdown.print_center += cost;
        } else if (name.includes('passport') || name.includes('pan') || name.includes('aadhaar') || name.includes('voter') || name.includes('ration') || name.includes('certificate')) {
          serviceCategoryBreakdown.government += cost;
        } else if (name.includes('ticket') || name.includes('bus') || name.includes('train') || name.includes('flight') || name.includes('hotel')) {
          serviceCategoryBreakdown.travel += cost;
        } else if (name.includes('scholarship') || name.includes('admission') || name.includes('exam') || name.includes('college')) {
          serviceCategoryBreakdown.education += cost;
        } else if (name.includes('bill') || name.includes('recharge') || name.includes('fastag')) {
          serviceCategoryBreakdown.utility += cost;
        } else {
          serviceCategoryBreakdown.custom += cost;
        }
      });
    });

    return NextResponse.json({
      success: true,
      stats: {
        todayRevenue,
        monthRevenue,
        totalCustomers,
        activeCustomers,
        pendingTasks,
        completedTasks,
        printCount,
        scanCount,
        xeroxCount,
        laminationCount,
      },
      chartData: last7Days,
      categoryData: Object.keys(serviceCategoryBreakdown).map((key) => ({
        name: key.replace('_', ' ').toUpperCase(),
        value: serviceCategoryBreakdown[key],
      })),
    });
  } catch (error) {
    console.error('Analytics compile error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
