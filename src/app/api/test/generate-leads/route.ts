import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { allocationMutex } from '@/lib/mutex';
import { allocateProviders } from '@/lib/allocation';
import { appEmitter, UPDATE_EVENT } from '@/lib/events';
import Service from '@/models/Service';
import Lead from '@/models/Lead';

export async function POST() {
  try {
    await connectToDatabase();

    // 1. Get services to assign
    const services = await Service.find({});
    if (services.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No services found. Run seeding first.' },
        { status: 400 }
      );
    }

    // 2. Define 10 unique lead payloads to test concurrency
    const testLeads = Array.from({ length: 10 }).map((_, index) => {
      // Rotate services (Service 1, Service 2, Service 3)
      const service = services[index % services.length];
      const leadNum = index + 1;
      return {
        name: `Concurrent Customer ${leadNum}`,
        phoneNumber: `987654321${index}`, // Unique phone numbers
        city: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'][index % 5],
        serviceId: service._id,
        serviceName: service.name,
        serviceCode: service.code,
        description: `This is test lead number ${leadNum} submitted concurrently.`,
      };
    });

    // 3. Process all 10 leads concurrently using Promise.all
    // Each request will attempt to acquire the lock. They will execute sequentially
    // through the Mutex, ensuring database consistency and correct round-robin allocation.
    const results = await Promise.all(
      testLeads.map(async (payload) => {
        const release = await allocationMutex.acquire();
        try {
          // Double-check duplicate in database
          const existingLead = await Lead.findOne({
            phoneNumber: payload.phoneNumber,
            serviceId: payload.serviceId,
          });

          if (existingLead) {
            return {
              name: payload.name,
              success: false,
              error: 'Duplicate lead detected',
            };
          }

          // Allocate providers
          const assigned = await allocateProviders(payload.serviceCode);

          // Save lead
          const lead = new Lead({
            name: payload.name,
            phoneNumber: payload.phoneNumber,
            city: payload.city,
            serviceId: payload.serviceId,
            description: payload.description,
            assignedProviders: assigned.map((p) => p._id),
          });

          await lead.save();

          return {
            name: payload.name,
            service: payload.serviceName,
            success: true,
            assignedProviders: assigned.map((p) => ({
              providerId: p.providerId,
              name: p.name,
              quota: p.quota,
            })),
          };
        } catch (err: any) {
          return {
            name: payload.name,
            success: false,
            error: err.message,
          };
        } finally {
          release();
        }
      })
    );

    // Notify dashboard of updates
    appEmitter.emit(UPDATE_EVENT);

    return NextResponse.json({
      success: true,
      message: 'Processed 10 concurrent leads.',
      results,
    });
  } catch (error: any) {
    console.error('Error generating concurrent leads:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
