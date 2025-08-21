import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Checking existing users...');
  
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
    orderBy: {
      role: 'asc',
    },
  });

  console.log('Existing users:');
  users.forEach(user => {
    console.log(`- ${user.email} (${user.name}) - Role: ${user.role}`);
  });

  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });