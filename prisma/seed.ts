import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Hash passwords
  const adminPassword = await bcrypt.hash('admin123', 10);
  const plannerPassword = await bcrypt.hash('planner123', 10);
  const technicianPassword = await bcrypt.hash('technician123', 10);
  const clientPassword = await bcrypt.hash('client123', 10);

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: 'admin@company.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  // Create planners
  const planner1 = await prisma.user.create({
    data: {
      email: 'planner1@company.com',
      name: 'Planner One',
      password: plannerPassword,
      role: 'PLANNER',
    },
  });

  const planner2 = await prisma.user.create({
    data: {
      email: 'planner2@company.com',
      name: 'Planner Two',
      password: plannerPassword,
      role: 'PLANNER',
    },
  });

  // Create technicians
  const technician1 = await prisma.user.create({
    data: {
      email: 'technician1@company.com',
      name: 'Technician One',
      password: technicianPassword,
      role: 'TECHNICIAN',
    },
  });

  const technician2 = await prisma.user.create({
    data: {
      email: 'technician2@company.com',
      name: 'Technician Two',
      password: technicianPassword,
      role: 'TECHNICIAN',
    },
  });

  // Create client
  const client = await prisma.user.create({
    data: {
      email: 'client@company.com',
      name: 'Client User',
      password: clientPassword,
      role: 'CLIENT',
    },
  });

  // Create a building for the client
  const building = await prisma.building.create({
    data: {
      name: 'Main Office',
      address: '123 Business Street, City',
      description: 'Main office building',
      clientId: client.id,
    },
  });

  console.log('Database seeded successfully!');
  console.log('Created users:');
  console.log(`- Admin: ${admin.email} (password: admin123)`);
  console.log(`- Planner 1: ${planner1.email} (password: planner123)`);
  console.log(`- Planner 2: ${planner2.email} (password: planner123)`);
  console.log(`- Technician 1: ${technician1.email} (password: technician123)`);
  console.log(`- Technician 2: ${technician2.email} (password: technician123)`);
  console.log(`- Client: ${client.email} (password: client123)`);
  console.log(`- Building: ${building.name} for ${client.name}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });