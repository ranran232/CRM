import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { getSession } from '@/lib/auth';
import { calculateAge } from '@/lib/utils-server';
import { differenceInMonths, parseISO, format, startOfMonth, subMonths } from 'date-fns';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Get all customers
    const customers = await db.collection('customers').find({}).toArray();
    
    // Get all interactions
    const interactions = await db.collection('interactions').find({}).toArray();

    // Total customers
    const totalCustomers = customers.length;

    // New customers this month
    const thisMonthStart = startOfMonth(new Date());
    const newCustomersThisMonth = customers.filter(c => 
      new Date(c.createdAt) >= thisMonthStart
    ).length;

    // Upcoming follow-ups
    const today = new Date().toISOString().split('T')[0];
    const upcomingFollowUps = interactions.filter(i => 
      i.followUpDate && i.followUpDate >= today && !i.followUpCompleted
    ).length;

    // Average age
    const ages = customers
      .filter(c => c.dateOfBirth)
      .map(c => calculateAge(c.dateOfBirth));
    const avgAge = ages.length > 0 ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : 0;

    // Gender distribution
    const genderMap = new Map<string, number>();
    customers.forEach(c => {
      const gender = c.gender || 'unknown';
      genderMap.set(gender, (genderMap.get(gender) || 0) + 1);
    });
    const genderDistribution = Array.from(genderMap.entries()).map(([gender, count]) => ({ gender, count }));

    // Age distribution
    const ageRanges = [
      { label: '0-18', min: 0, max: 18 },
      { label: '19-25', min: 19, max: 25 },
      { label: '26-35', min: 26, max: 35 },
      { label: '36-45', min: 36, max: 45 },
      { label: '46-55', min: 46, max: 55 },
      { label: '56+', min: 56, max: 200 },
    ];
    const ageDistribution = ageRanges.map(range => ({
      range: range.label,
      count: customers.filter(c => {
        const age = c.dateOfBirth ? calculateAge(c.dateOfBirth) : 0;
        return age >= range.min && age <= range.max;
      }).length,
    }));

    // Customer growth (last 6 months)
    const customerGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(new Date(), i));
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      
      const count = customers.filter(c => new Date(c.createdAt) < monthEnd).length;
      customerGrowth.push({
        month: format(monthStart, 'MMM'),
        count,
      });
    }

    // Interaction frequency by type
    const typeMap = new Map<string, number>();
    interactions.forEach(i => {
      typeMap.set(i.type, (typeMap.get(i.type) || 0) + 1);
    });
    const interactionFrequency = Array.from(typeMap.entries()).map(([type, count]) => ({ type, count }));

    // Inactive customers (no contact in 3+ months)
    const threeMonthsAgo = subMonths(new Date(), 3);
    const lastContactMap = new Map<string, Date>();
    interactions.forEach(i => {
      const existing = lastContactMap.get(i.customerId);
      const current = new Date(i.date);
      if (!existing || current > existing) {
        lastContactMap.set(i.customerId, current);
      }
    });

    const inactiveCustomers = customers.filter(c => {
      const lastContact = lastContactMap.get(c._id.toString());
      return !lastContact || lastContact < threeMonthsAgo;
    }).length;

    // Upcoming birthdays this month
    const currentMonth = new Date().getMonth();
    const birthdaysThisMonth = customers.filter(c => {
      if (!c.dateOfBirth) return false;
      return parseISO(c.dateOfBirth).getMonth() === currentMonth;
    }).map(c => ({
      _id: c._id.toString(),
      name: c.name,
      dateOfBirth: c.dateOfBirth,
      date: format(parseISO(c.dateOfBirth), 'MMMM d'),
    }));

    return NextResponse.json({
      totalCustomers,
      newCustomersThisMonth,
      upcomingFollowUps,
      avgAge,
      genderDistribution,
      ageDistribution,
      customerGrowth,
      interactionFrequency,
      inactiveCustomers,
      birthdaysThisMonth,
    });
  } catch (error) {
    console.error('Failed to fetch dashboard:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}