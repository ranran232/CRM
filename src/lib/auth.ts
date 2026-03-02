import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import clientPromise from './mongodb';
import { UserRole } from '@/types';

const secretKey = process.env.JWT_SECRET || 'fallback-secret-key';
const key = new TextEncoder().encode(secretKey);

export interface UserPayload {
  userId: string;
  username: string;
  role: UserRole;
  [key: string]: string;
}

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hashedPassword);
}

export async function createSession(userId: string, username: string, role: UserRole = 'staff'): Promise<void> {
  const payload: UserPayload = { userId, username, role };
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);
  
  const cookieStore = await cookies();
  cookieStore.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export async function getSession(): Promise<UserPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  
  if (!token) return null;
  
  try {
    const { payload } = await jwtVerify(token, key);
    return payload as UserPayload;
  } catch {
    return null;
  }
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

export async function getUserByUsername(username: string) {
  const client = await clientPromise;
  const db = client.db();
  return db.collection('users_auth').findOne({ username });
}

export async function createUser(username: string, password: string, role: UserRole = 'staff') {
  const client = await clientPromise;
  const db = client.db();
  const hashedPassword = await hashPassword(password);
  
  const result = await db.collection('users_auth').insertOne({
    username,
    password: hashedPassword,
    role,
    createdAt: new Date(),
  });
  
  return { _id: result.insertedId, username, role };
}

export async function logActivity(
  entityType: 'customer' | 'interaction',
  entityId: string,
  action: 'create' | 'update' | 'delete',
  userId: string,
  username: string,
  details: string
) {
  const client = await clientPromise;
  const db = client.db();
  
  await db.collection('activity_logs').insertOne({
    entityType,
    entityId,
    action,
    userId,
    username,
    details,
    createdAt: new Date(),
  });
}