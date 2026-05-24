import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { seedDatabase } from '@/lib/seed';
import Service from '@/models/Service';

declare global {
  // eslint-disable-next-line no-var
  var dbSeeded: boolean | undefined;
}

async function ensureDbInitialized() {
  await connectToDatabase();
  if (!global.dbSeeded) {
    await seedDatabase();
    global.dbSeeded = true;
  }
}

export async function GET() {
  try {
    await ensureDbInitialized();
    const services = await Service.find({}).sort({ name: 1 });
    return NextResponse.json({ success: true, services });
  } catch (error: any) {
    console.error('Error fetching services:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
