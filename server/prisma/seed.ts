import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  // Clean up existing data to avoid unique constraint errors during seed
  await prisma.application.deleteMany();
  await prisma.jobListing.deleteMany();
  await prisma.companyProfile.deleteMany();
  await prisma.jobSeekerProfile.deleteMany();
  await prisma.user.deleteMany();

  // Create an employer user
  const employerPassword = await bcrypt.hash('password123', 10);
  const employerUser = await prisma.user.create({
    data: {
      email: 'employer@techcorp.com',
      passwordHash: employerPassword,
      role: 'employer',
      isEmailVerified: true,
      companyProfile: {
        create: {
          companyName: 'TechCorp Innovation',
          industry: 'Technology',
          location: 'San Francisco, CA',
          description: 'A leading tech company building scalable digital products.',
        }
      }
    },
    include: { companyProfile: true }
  });

  const companyId = employerUser.companyProfile!.id;

  // Create some jobs
  await prisma.jobListing.createMany({
    data: [
      {
        title: 'Senior Frontend Engineer',
        description: 'We are looking for an experienced React developer to lead our UI architecture. You will work with a modern stack including Next.js, Framer Motion, and Tailwind CSS.',
        requirements: 'React, TypeScript, Tailwind, 5+ years experience',
        jobType: 'full-time',
        location: 'Remote',
        salaryMin: 120000,
        salaryMax: 160000,
        industry: 'Software',
        companyId: companyId
      },
      {
        title: 'Backend Systems Developer',
        description: 'Join our core platform team to build high-concurrency microservices in Go and Node.js. Strong database design skills required.',
        requirements: 'Node.js, PostgreSQL, Docker, Kubernetes',
        jobType: 'full-time',
        location: 'New York, NY',
        salaryMin: 130000,
        salaryMax: 175000,
        industry: 'Software',
        companyId: companyId
      },
      {
        title: 'UI/UX Designer',
        description: 'Design beautiful, intuitive interfaces for our upcoming B2B SAAS platform.',
        requirements: 'Figma, Prototyping, Design Systems',
        jobType: 'contract',
        location: 'Remote',
        salaryMin: 80000,
        salaryMax: 110000,
        industry: 'Design',
        companyId: companyId
      }
    ]
  });

  console.log('Successfully seeded database with jobs!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
