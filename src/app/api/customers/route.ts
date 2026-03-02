import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession, logActivity } from '@/lib/auth';
import { calculateAge } from '@/lib/utils-server';
import { ObjectId } from 'mongodb';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const gender = searchParams.get('gender') || '';
    const minAge = parseInt(searchParams.get('minAge') || '0');
    const maxAge = parseInt(searchParams.get('maxAge') || '200');
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || [];
    const inactiveMonths = parseInt(searchParams.get('inactiveMonths') || '0');

    const client = await clientPromise;
    const db = client.db();
    
    let query: Record<string, unknown> = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { occupation: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (gender) {
      query.gender = gender;
    }
    
    if (tags.length > 0) {
      query.tags = { $in: tags };
    }

    const customers = await db.collection('customers').find(query).sort({ createdAt: -1 }).toArray();
    
    // Filter by age and inactive months in JS (simpler than aggregation)
    let filtered = customers.map(c => ({
      ...c,
      _id: c._id.toString(),
      age: c.dateOfBirth ? calculateAge(c.dateOfBirth) : 0,
    }));

    if (minAge > 0 || maxAge < 200) {
      filtered = filtered.filter(c => c.age >= minAge && c.age <= maxAge);
    }

    // Get last interaction for each customer
    const interactions = await db.collection('interactions')
      .find({ customerId: { $in: filtered.map(c => c._id) } })
      .sort({ date: -1 })
      .toArray();

    const lastInteractionMap = new Map<string, Date>();
    interactions.forEach(i => {
      if (!lastInteractionMap.has(i.customerId)) {
        lastInteractionMap.set(i.customerId, new Date(i.date));
      }
    });

    // Filter by inactive months
    if (inactiveMonths > 0) {
      const cutoff = new Date();
      cutoff.setMonth(cutoff.getMonth() - inactiveMonths);
      filtered = filtered.filter(c => {
        const lastContact = lastInteractionMap.get(c._id);
        return !lastContact || lastContact < cutoff;
      });
    }

    // Add last contact date
    const result = filtered.map(c => ({
      ...c,
      lastContactDate: lastInteractionMap.get(c._id)?.toISOString() || null,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch customers:', error);
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const client = await clientPromise;
    const db = client.db();

    const customer = {
      name: body.name,
      email: body.email || '',
      phone: body.phone || '',
      address: body.address || '',
      gender: body.gender || '',
      occupation: body.occupation || '',
      dateOfBirth: body.dateOfBirth || null,
      tags: body.tags || [],
      notes: body.notes || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection('customers').insertOne(customer);
    
    await logActivity('customer', result.insertedId.toString(), 'create', session.userId, session.username, `Created customer: ${customer.name}`);

    return NextResponse.json({
      ...customer,
      _id: result.insertedId.toString(),
      age: customer.dateOfBirth ? calculateAge(customer.dateOfBirth) : 0,
    });
  } catch (error) {
    console.error('Failed to create customer:', error);
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 });
  }
}