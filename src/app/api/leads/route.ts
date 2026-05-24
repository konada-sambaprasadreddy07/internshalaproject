import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { allocationMutex } from '@/lib/mutex';
import { allocateProviders } from '@/lib/allocation';
import { appEmitter, UPDATE_EVENT } from '@/lib/events';
import Service from '@/models/Service';
import Lead from '@/models/Lead';

export async function POST(req: NextRequest) {
  // Acquire the allocation mutex to handle concurrency safely
  const release = await allocationMutex.acquire();

  try {
    const body = await req.json();
    const { name, phoneNumber, city, serviceId, description } = body;

    // 1. Validation
    if (!name || !phoneNumber || !city || !serviceId || !description) {
      return NextResponse.json(
        { success: false, error: 'All fields are required' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // 2. Fetch service to get its code
    const service = await Service.findById(serviceId);
    if (!service) {
      return NextResponse.json(
        { success: false, error: 'Selected service does not exist' },
        { status: 404 }
      );
    }

    // 3. Double-check duplicate phone number + service constraint in code (in addition to DB index)
    const existingLead = await Lead.findOne({ phoneNumber, serviceId });
    if (existingLead) {
      return NextResponse.json(
        {
          success: false,
          error: `Duplicate Rule: The phone number ${phoneNumber} has already submitted an enquiry for ${service.name}.`,
        },
        { status: 400 }
      );
    }

    // 4. Run allocation logic
    let assignedProviders = [];
    try {
      assignedProviders = await allocateProviders(service.code);
    } catch (allocError: any) {
      return NextResponse.json(
        { success: false, error: `Allocation failed: ${allocError.message}` },
        { status: 500 }
      );
    }

    // 5. Save the lead in the database
    const lead = new Lead({
      name,
      phoneNumber,
      city,
      serviceId,
      description,
      assignedProviders: assignedProviders.map((p) => p._id),
    });

    await lead.save();

    // 6. Notify SSE subscribers that data has changed
    appEmitter.emit(UPDATE_EVENT);

    return NextResponse.json({
      success: true,
      message: 'Lead created and distributed successfully',
      lead: {
        _id: lead._id,
        name: lead.name,
        phoneNumber: lead.phoneNumber,
        city: lead.city,
        description: lead.description,
        createdAt: lead.createdAt,
      },
      assignedProviders: assignedProviders.map((p) => ({
        providerId: p.providerId,
        name: p.name,
        quota: p.quota,
      })),
    });
  } catch (error: any) {
    console.error('Error creating lead:', error);
    
    // Capture MongoDB duplicate key index error (code 11000)
    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          error: 'Duplicate Rule: This phone number has already submitted an enquiry for this service (database-level constraint).',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  } finally {
    // Release the mutex to let the next request execute
    release();
  }
}

export async function GET() {
  try {
    await connectToDatabase();
    const leads = await Lead.find({})
      .populate('serviceId')
      .populate('assignedProviders')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, leads });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
