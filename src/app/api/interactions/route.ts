import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession, logActivity } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId') || '';
    const upcoming = searchParams.get('upcoming') === 'true';

    const client = await clientPromise;
    const db = client.db();

    const query: Record<string, unknown> = {};
    
    if (customerId) {
      query.customerId = customerId;
    }
    
    if (upcoming) {
      query.followUpDate = { $gte: new Date().toISOString().split('T')[0] };
      query.followUpCompleted = false;
    }

    const interactions = await db.collection('interactions')
      .find(query)
      .sort({ date: -1 })
      .toArray();

    return NextResponse.json(interactions.map(i => ({ ...i, _id: i._id.toString() })));
  } catch (error) {
    console.error('Failed to fetch interactions:', error);
    return NextResponse.json({ error: 'Failed to fetch interactions' }, { status: 500 });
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

    const interaction = {
      customerId: body.customerId,
      type: body.type || 'other',
      date: body.date || new Date().toISOString().split('T')[0],
      notes: body.notes || '',
      followUpDate: body.followUpDate || null,
      followUpCompleted: false,
      createdAt: new Date(),
    };

    const result = await db.collection('interactions').insertOne(interaction);
    
    await logActivity('interaction', result.insertedId.toString(), 'create', session.userId, session.username, `Added ${interaction.type} interaction`);

    return NextResponse.json({ ...interaction, _id: result.insertedId.toString() });
  } catch (error) {
    console.error('Failed to create interaction:', error);
    return NextResponse.json({ error: 'Failed to create interaction' }, { status: 500 });
  }
}