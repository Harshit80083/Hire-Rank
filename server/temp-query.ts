import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  try {
    const profile = await prisma.jobSeekerProfile.findFirst();
    console.log('---JSON_START---');
    console.log(JSON.stringify(profile, null, 2));
    console.log('---JSON_END---');
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
