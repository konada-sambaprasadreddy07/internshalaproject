import { NextRequest } from 'next/server';
import { appEmitter, UPDATE_EVENT } from '@/lib/events';
import { connectToDatabase } from '@/lib/db';
import Provider from '@/models/Provider';
import Lead from '@/models/Lead';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const responseHeaders = new Headers({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
  });

  const stream = new ReadableStream({
    async start(controller) {
      // Helper to enqueue message in SSE format
      const sendEvent = (data: any) => {
        try {
          controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
        } catch (e) {
          console.error('Error enqueuing SSE event:', e);
        }
      };

      // Function to query latest data and send it
      const streamLatestData = async () => {
        try {
          await connectToDatabase();
          const providers = await Provider.find({}).sort({ providerId: 1 }).lean();
          const leads = await Lead.find({})
            .populate('serviceId')
            .sort({ createdAt: -1 })
            .lean();

          const providerData = providers.map((provider) => {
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

          sendEvent({ success: true, providers: providerData });
        } catch (err) {
          console.error('SSE data fetch error:', err);
          sendEvent({ success: false, error: 'Failed to fetch updates' });
        }
      };

      // Send initial data
      await streamLatestData();

      // Listen for updates
      const onUpdate = async () => {
        await streamLatestData();
      };

      appEmitter.on(UPDATE_EVENT, onUpdate);

      // Keep-alive interval
      const pingInterval = setInterval(() => {
        try {
          controller.enqueue(': ping\n\n');
        } catch (e) {
          // Stream might already be closed
        }
      }, 25000);

      // Clean up when client aborts
      req.signal.addEventListener('abort', () => {
        appEmitter.off(UPDATE_EVENT, onUpdate);
        clearInterval(pingInterval);
        try {
          controller.close();
        } catch (e) {
          // Stream might already be closed
        }
      });
    },
  });

  return new Response(stream, { headers: responseHeaders });
}
