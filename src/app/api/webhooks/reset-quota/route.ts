import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { appEmitter, UPDATE_EVENT } from '@/lib/events';
import Provider from '@/models/Provider';
import ProcessedEvent from '@/models/ProcessedEvent';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { eventId } = body;

    if (!eventId) {
      return NextResponse.json(
        { success: false, error: 'eventId is required for idempotency' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // 1. Check if the event was already processed
    const alreadyProcessed = await ProcessedEvent.findOne({ eventId });
    if (alreadyProcessed) {
      return NextResponse.json({
        success: true,
        message: 'Webhook event already processed (idempotent)',
        status: 'duplicate',
      });
    }

    // 2. Mark the event as processed to prevent double execution (Idempotency)
    await ProcessedEvent.create({ eventId });

    // 3. Reset all providers' quotas to 10
    await Provider.updateMany(
      { providerId: { $in: [1, 2, 3, 4, 5, 6, 7, 8] } },
      { $set: { quota: 10 } }
    );

    // 4. Emit update event to refresh dashboards in real-time
    appEmitter.emit(UPDATE_EVENT);

    return NextResponse.json({
      success: true,
      message: 'Provider quotas successfully reset to 10',
      status: 'processed',
    });
  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
