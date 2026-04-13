# HireRank - Job Portal Platform

HireRank is a modern job hiring website built for candidates, recruiters, and campus talent teams. The platform aims to connect job seekers and recruiters on a single system, making the hiring process simpler and more organized.

## Overview
This platform brings job discovery, smart applications, recruiter workflows, and project documentation together in one seamless experience. I worked on designing the frontend, backend structure, and basic workflow of the website, which helped me gain practical experience in building real-world platforms.

## Feature Highlights
- **Stunning UI/UX**: Designed using Tailwind CSS and Framer Motion for premium micro-animations and a soft, modern aesthetic.
- **Job Seeker Workflows**: Built-in tabs for candidates to easily "Browse Jobs" and track "My Applications".
- **Dynamic Empty States**: Contextual zero-data designs depending on database fullness.
- **RESTful API Backend**: A robust Express.js backend handling user authentication, profile creation, and dynamic job fetching.
- **Database Architecture**: Complex models leveraging Prisma ORM to relate Users to Company Profiles and individual Job applications.

## Technology Stack
- **Frontend**: React, Vite, Tailwind CSS, Lucide React, Framer Motion
- **Backend**: Node.js, Express, Prisma ORM, SQLite
- **Architecture**: Monorepo (`client` and `server` structure)

## Running Locally
In the root directory, simply install dependencies and boot both development servers:
```bash
# Install root workspaces
npm install

# Start the Node.js / Prisma Backend
npm run dev:server

# Start the Vite React Frontend
npm run dev:client
```
The application will launch with a beautifully redesigned "Where Skills Get Hired" landing page!
