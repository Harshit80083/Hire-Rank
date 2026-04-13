import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.findMany();
    const seekerProfiles = await prisma.jobSeekerProfile.findMany();
    const companyProfiles = await prisma.companyProfile.findMany();
    const jobs = await prisma.jobListing.findMany();
    const applications = await prisma.application.findMany();

    console.log('---DATA_START---');
    console.log(JSON.stringify({ users, seekerProfiles, companyProfiles, jobs, applications }, null, 2));
    console.log('---DATA_END---');
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
