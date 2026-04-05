import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Test admin account
  const adminHash = await bcrypt.hash('johndoe123', 12);
  await prisma.user.upsert({
    where: { email: 'john@doe.com' },
    update: { passwordHash: adminHash, role: 'admin' },
    create: {
      email: 'john@doe.com',
      name: 'Admin',
      passwordHash: adminHash,
      role: 'admin',
      riotName: 'DavidG',
      riotTag: 'EUW',
      region: 'eu',
    },
  });

  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
