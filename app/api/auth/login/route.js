import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/lib/models/User';
import ActivityLog from '@/lib/models/ActivityLog';
import { comparePassword, signToken, hashPassword } from '@/lib/auth';
import fs from 'fs';

export async function POST(request) {
  try {
    await connectDB();
    
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }
    
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
    }

    // Seed the database if no users exist
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const hashedPassword = await hashPassword('admin123');
      const seedUser = new User({
        username: 'admin',
        password: hashedPassword,
        role: 'super_admin',
        name: 'Super Administrator',
        active: true,
      });
      await seedUser.save();
      console.log('Database seeded with admin/admin123');
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    if (!user.active) {
      return NextResponse.json({ error: 'User account is inactive' }, { status: 403 });
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = signToken({
      userId: user._id,
      username: user.username,
      role: user.role,
      name: user.name,
    });

    // Log user login activity
    try {
      const log = new ActivityLog({
        userId: user._id,
        username: user.username,
        action: 'USER_LOGIN',
        details: `Operator logged in from terminal`,
        ipAddress: request.headers.get('x-forwarded-for') || '127.0.0.1',
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to save login log:', logErr);
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        name: user.name,
      },
    });

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    try {
      fs.writeFileSync('login_error.log', `Timestamp: ${new Date().toISOString()}\nError: ${error.stack || error.message || error}\n`);
    } catch (e) {
      console.error('Failed to write login error log:', e);
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
