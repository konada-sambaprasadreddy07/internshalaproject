import Provider, { IProvider } from '../models/Provider';
import { connectToDatabase } from './db';

interface AllocationRule {
  mandatoryIds: number[];
  poolIds: number[];
}

const SERVICE_RULES: Record<string, AllocationRule> = {
  service_1: {
    mandatoryIds: [1],
    poolIds: [2, 3, 4],
  },
  service_2: {
    mandatoryIds: [5],
    poolIds: [6, 7, 8],
  },
  service_3: {
    mandatoryIds: [1, 4],
    poolIds: [2, 3, 5, 6, 7, 8],
  },
};

/**
 * Allocates exactly 3 providers for a given service code based on mandatory rules and fair allocation.
 * Must be run under Mutex lock to prevent concurrency conflicts.
 */
export async function allocateProviders(serviceCode: string): Promise<IProvider[]> {
  await connectToDatabase();

  const rule = SERVICE_RULES[serviceCode];
  if (!rule) {
    throw new Error(`Invalid service code: ${serviceCode}`);
  }

  // 1. Fetch all providers to evaluate their current quota and lastAssignedAt status
  const allProviders = await Provider.find({ providerId: { $in: [1, 2, 3, 4, 5, 6, 7, 8] } });
  
  const providerMap = new Map<number, IProvider>();
  allProviders.forEach((p) => {
    providerMap.set(p.providerId, p);
  });

  const selectedProviders: IProvider[] = [];

  // 2. Select mandatory providers if they have quota available
  for (const mId of rule.mandatoryIds) {
    const provider = providerMap.get(mId);
    if (provider && provider.quota > 0) {
      selectedProviders.push(provider);
    }
  }

  // 3. Determine how many more providers we need (exactly 3 total)
  const slotsNeeded = 3 - selectedProviders.length;

  if (slotsNeeded > 0) {
    // Get list of eligible pool providers
    // They must:
    // - Be in the pool for this service
    // - Have quota > 0
    // - Not already be selected (in case a provider is somehow in both lists, which isn't true for our rules, but good practice)
    const selectedIds = new Set(selectedProviders.map((p) => p.providerId));
    
    const eligiblePoolProviders = allProviders.filter((p) => {
      return (
        rule.poolIds.includes(p.providerId) &&
        p.quota > 0 &&
        !selectedIds.has(p.providerId)
      );
    });

    // Sort eligible pool providers fairly:
    // - Primary key: lastAssignedAt ascending (nulls first)
    // - Secondary key (tie-breaker): providerId ascending
    eligiblePoolProviders.sort((a, b) => {
      if (a.lastAssignedAt === null && b.lastAssignedAt === null) {
        return a.providerId - b.providerId;
      }
      if (a.lastAssignedAt === null) return -1;
      if (b.lastAssignedAt === null) return 1;
      
      const timeDiff = a.lastAssignedAt.getTime() - b.lastAssignedAt.getTime();
      if (timeDiff !== 0) {
        return timeDiff;
      }
      return a.providerId - b.providerId;
    });

    // Select the top N needed providers from the sorted pool
    const poolSelected = eligiblePoolProviders.slice(0, slotsNeeded);
    selectedProviders.push(...poolSelected);
  }

  // 4. Update the selected providers' records in the database
  const now = new Date();
  for (const provider of selectedProviders) {
    provider.quota -= 1;
    provider.leadsReceived += 1;
    provider.lastAssignedAt = now;
    await provider.save();
  }

  return selectedProviders;
}
