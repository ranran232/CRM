import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession, logActivity } from '@/lib/auth';
import { calculateAge } from '@/lib/utils-server';
import { ObjectId } from 'mongodb';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const client = await clientPromise;
    const db = client.db();
    
    const customer = await db.collection('customers').findOne({ _id: new ObjectId(id) });
    
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Get interactions for this customer
    const interactions = await db.collection('interactions')
      .find({ customerId: id })
      .sort({ date: -1 })
      .toArray();

    // Get activity logs for this customer
    const activityLogs = await db.collection('activity_logs')
      .find({ entityId: id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      ...customer,
      _id: customer._id.toString(),
      age: customer.dateOfBirth ? calculateAge(customer.dateOfBirth) : 0,
      interactions: interactions.map(i => ({ ...i, _id: i._id.toString() })),
      activityLogs: activityLogs.map(l => ({ ...l, _id: l._id.toString() })),
    });
  } catch (error) {
    console.error('Failed to fetch customer:', error);
    return NextResponse.json({ error: 'Failed to fetch customer' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const client = await clientPromise;
    const db = client.db();

    const updateData = {
      name: body.name,
      email: body.email || '',
      phone: body.phone || '',
      address: body.address || '',
      gender: body.gender || '',
      occupation: body.occupation || '',
      dateOfBirth: body.dateOfBirth || null,
      tags: body.tags || [],
      notes: body.notes || '',
      updatedAt: new Date(),
    };

    const result = await db.collection('customers').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    await logActivity('customer', id, 'update', session.userId, session.username, `Updated customer: ${updateData.name}`);

    return NextResponse.json({
      ...updateData,
      _id: id,
      age: updateData.dateOfBirth ? calculateAge(updateData.dateOfBirth) : 0,
    });
  } catch (error) {
    console.error('Failed to update customer:', error);
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const client = await clientPromise;
    const db = client.db();

    const customer = await db.collection('customers').findOne({ _id: new ObjectId(id) });
    
    const result = await db.collection('customers').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    // Delete related interactions
    await db.collection('interactions').deleteMany({ customerId: id });
    
    await logActivity('customer', id, 'delete', session.userId, session.username, `Deleted customer: ${customer?.name || 'Unknown'}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete customer:', error);
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}