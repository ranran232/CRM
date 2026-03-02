import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession, logActivity } from '@/lib/auth';
import { ObjectId } from 'mongodb';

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

    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.followUpCompleted !== undefined) {
      updateData.followUpCompleted = body.followUpCompleted;
    }
    if (body.notes !== undefined) {
      updateData.notes = body.notes;
    }

    const result = await db.collection('interactions').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Interaction not found' }, { status: 404 });
    }

    await logActivity('interaction', id, 'update', session.userId, session.username, 'Updated interaction');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update interaction:', error);
    return NextResponse.json({ error: 'Failed to update interaction' }, { status: 500 });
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

    const result = await db.collection('interactions').deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Interaction not found' }, { status: 404 });
    }

    await logActivity('interaction', id, 'delete', session.userId, session.username, 'Deleted interaction');

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete interaction:', error);
    return NextResponse.json({ error: 'Failed to delete interaction' }, { status: 500 });
  }
}