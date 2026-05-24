import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { seedDatabase } from '@/lib/seed';
import Provider from '@/models/Provider';
import Lead from '@/models/Lead';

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

    // 1. Fetch all providers sorted by ID
    const providers = await Provider.find({}).sort({ providerId: 1 }).lean();

    // 2. Fetch all leads with their services, sorted by latest first
    const leads = await Lead.find({})
      .populate('serviceId')
      .sort({ createdAt: -1 })
      .lean();

    // 3. Map leads to their assigned providers
    const providerData = providers.map((provider) => {
      // Find leads assigned to this provider
      const assignedLeads = leads.filter((lead) => {
        const assignedIds = (lead.assignedProviders || []).map((id: any) => id.toString());
        return assignedIds.includes(provider._id.toString());
      });

      return {
        _id: provider._id,
        providerId: provider.providerId,
        name: provider.name,
        quota: provider.quota,
        leadsReceived: provider.leadsReceived,
        lastAssignedAt: provider.lastAssignedAt,
        leads: assignedLeads.map((lead: any) => ({
          _id: lead._id,
          name: lead.name,
          phoneNumber: lead.phoneNumber,
          city: lead.city,
          description: lead.description,
          service: lead.serviceId ? lead.serviceId.name : 'Unknown Service',
          createdAt: lead.createdAt,
        })),
      };
    });

    return NextResponse.json({ success: true, providers: providerData });
  } catch (error: any) {
    console.error('Error fetching providers:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
