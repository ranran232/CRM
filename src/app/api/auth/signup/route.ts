import { NextResponse } from 'next/server';
import { createUser, getUserByUsername, createSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
    }

    if (username.length < 3) {
      return NextResponse.json({ error: 'Username must be at least 3 characters' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const existingUser = await getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 });
    }

    // First user becomes admin
    const client = await import('@/lib/mongodb').then(m => m.default);
    const db = client.db();
    const userCount = await db.collection('users_auth').countDocuments();
    const role = userCount === 0 ? 'admin' : 'staff';

    const user = await createUser(username, password, role);
    await createSession(user._id.toString(), user.username, role);

    return NextResponse.json({ success: true, username: user.username, role });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 });
  }
}