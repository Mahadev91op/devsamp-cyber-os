import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Service from '@/lib/models/Service';
import ActivityLog from '@/lib/models/ActivityLog';
import { verifyToken } from '@/lib/auth';

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const favorite = searchParams.get('favorite');
    const search = searchParams.get('search');

    let query = { active: true };
    if (category) query.category = category;
    if (favorite === 'true') query.isFavorite = true;
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Seed services if database is empty
    const serviceCount = await Service.countDocuments();
    if (serviceCount === 0) {
      const defaultServices = [
        // Government Services
        { name: 'Passport Application', category: 'government', baseCharges: 150, govtFees: 1500, requiredDocuments: ['Aadhaar Card', 'Address Proof', 'Photo', '10th Marksheet'], isFavorite: true },
        { name: 'PAN Card New/Correction', category: 'government', baseCharges: 100, govtFees: 107, requiredDocuments: ['Aadhaar Card', 'Photo', 'Signature'], isFavorite: true },
        { name: 'Aadhaar Update', category: 'government', baseCharges: 50, govtFees: 50, requiredDocuments: ['Aadhaar Card', 'Identity Proof', 'Address Proof'], isFavorite: true },
        { name: 'Voter ID Card', category: 'government', baseCharges: 50, govtFees: 0, requiredDocuments: ['Aadhaar Card', 'Photo', 'Age Proof'] },
        { name: 'Ration Card Application', category: 'government', baseCharges: 100, govtFees: 20, requiredDocuments: ['Family Photo', 'Aadhaar of all members', 'Income Certificate'] },
        { name: 'Income Certificate', category: 'government', baseCharges: 80, govtFees: 30, requiredDocuments: ['Aadhaar Card', 'Salary Slip/Declaration', 'Ration Card'] },
        { name: 'Caste Certificate', category: 'government', baseCharges: 80, govtFees: 30, requiredDocuments: ['Aadhaar Card', 'Father Caste Certificate', 'Land Proof'] },
        { name: 'Domicile Certificate', category: 'government', baseCharges: 80, govtFees: 30, requiredDocuments: ['Aadhaar Card', 'Ration Card', 'Self Declaration'] },
        
        // Travel
        { name: 'Railway Ticket Booking', category: 'travel', baseCharges: 50, govtFees: 0, requiredDocuments: ['ID Proof', 'Travel Details'], isFavorite: true },
        { name: 'Bus Ticket Booking', category: 'travel', baseCharges: 40, govtFees: 0, requiredDocuments: ['Travel Details'] },
        { name: 'Flight Ticket Booking', category: 'travel', baseCharges: 150, govtFees: 0, requiredDocuments: ['Aadhaar/Passport', 'Travel Details'] },
        { name: 'Hotel Booking', category: 'travel', baseCharges: 100, govtFees: 0, requiredDocuments: ['ID Proof'] },

        // Education
        { name: 'Scholarship Application', category: 'education', baseCharges: 100, govtFees: 0, requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Marksheet', 'Fee Receipt'], isFavorite: true },
        { name: 'College Admission Form', category: 'education', baseCharges: 100, govtFees: 0, requiredDocuments: ['Photo', 'Signature', 'Marksheets'] },
        { name: 'Exam Form Submission', category: 'education', baseCharges: 50, govtFees: 0, requiredDocuments: ['Admit Card/Roll No', 'Registration details'] },

        // Utility
        { name: 'Electricity Bill Payment', category: 'utility', baseCharges: 20, govtFees: 0, requiredDocuments: ['Consumer Number'] },
        { name: 'Water Bill Payment', category: 'utility', baseCharges: 20, govtFees: 0, requiredDocuments: ['Consumer Number'] },
        { name: 'Gas Cylinder Booking', category: 'utility', baseCharges: 15, govtFees: 0, requiredDocuments: ['Consumer ID/Mobile'] },
        { name: 'FASTag Recharge/New', category: 'utility', baseCharges: 50, govtFees: 0, requiredDocuments: ['RC Book', 'Aadhaar Card'] },

        // Print Center
        { name: 'Black & White Print', category: 'print_center', baseCharges: 5, govtFees: 0, requiredDocuments: [] },
        { name: 'Color Print', category: 'print_center', baseCharges: 15, govtFees: 0, requiredDocuments: [] },
        { name: 'Photocopy (Xerox)', category: 'print_center', baseCharges: 3, govtFees: 0, requiredDocuments: [] },
        { name: 'Document Scanning', category: 'print_center', baseCharges: 10, govtFees: 0, requiredDocuments: [] },
        { name: 'Lamination', category: 'print_center', baseCharges: 20, govtFees: 0, requiredDocuments: [] },
      ];
      await Service.insertMany(defaultServices);
    }

    const services = await Service.find(query).sort({ isFavorite: -1, name: 1 });
    return NextResponse.json({ success: true, services });
  } catch (error) {
    console.error('Fetch services error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const tokenCookie = request.cookies.get('auth_token');
    const decoded = verifyToken(tokenCookie?.value);
    if (!decoded || (decoded.role !== 'super_admin' && decoded.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permissions required.' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const { name, category, baseCharges, govtFees, requiredDocuments, isFavorite } = body;

    if (!name || !category) {
      return NextResponse.json({ error: 'Name and category are required' }, { status: 400 });
    }

    const service = new Service({
      name,
      category,
      baseCharges: Number(baseCharges) || 0,
      govtFees: Number(govtFees) || 0,
      requiredDocuments: requiredDocuments || [],
      isFavorite: !!isFavorite,
    });

    await service.save();

    // 1. Audit Logging
    try {
      const log = new ActivityLog({
        userId: decoded.userId,
        username: decoded.username,
        action: 'CREATE_SERVICE',
        details: `Created new catalog service "${name}" under category: ${category.toUpperCase()}`,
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

    return NextResponse.json({ success: true, service }, { status: 201 });
  } catch (error) {
    console.error('Create service error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
