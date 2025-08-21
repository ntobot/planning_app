import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Checking existing buildings...');
  
  const buildings = await prisma.building.findMany({
    include: {
      client: {
        select: {
          email: true,
          name: true,
        },
      },
    },
  });

  console.log('Existing buildings:');
  if (buildings.length === 0) {
    console.log('No buildings found');
  } else {
    buildings.forEach(building => {
      console.log(`- ${building.name} (${building.address}) - Client: ${building.client.name} (${building.client.email})`);
    });
  }

  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });