import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    const customers = await db.collection('customers').find({}).toArray();

    const data = customers.map(c => ({
      name: c.name || '',
      email: c.email || '',
      phone: c.phone || '',
      address: c.address || '',
      gender: c.gender || '',
      occupation: c.occupation || '',
      dateOfBirth: c.dateOfBirth || '',
      tags: (c.tags || []).join('; '),
      notes: c.notes || '',
      createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : '',
    }));

    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to export customers:', error);
    return NextResponse.json({ error: 'Failed to export customers' }, { status: 500 });
  }
}