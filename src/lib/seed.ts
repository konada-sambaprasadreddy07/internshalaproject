import { connectToDatabase } from './db';
import Service from '../models/Service';
import Provider from '../models/Provider';

export async function seedDatabase() {
  await connectToDatabase();

  // Check if services exist
  const serviceCount = await Service.countDocuments();
  if (serviceCount === 0) {
    console.log('Seeding services...');
    await Service.create([
      { name: 'Service 1', code: 'service_1' },
      { name: 'Service 2', code: 'service_2' },
      { name: 'Service 3', code: 'service_3' },
    ]);
    console.log('Services seeded successfully.');
  }

  // Check if providers exist
  const providerCount = await Provider.countDocuments();
  if (providerCount === 0) {
    console.log('Seeding providers...');
    const providersToCreate = [];
    for (let i = 1; i <= 8; i++) {
      providersToCreate.push({
        providerId: i,
        name: `Provider ${i}`,
        quota: 10,
        leadsReceived: 0,
        lastAssignedAt: null,
      });
    }
    await Provider.create(providersToCreate);
    console.log('Providers seeded successfully.');
  }
}
