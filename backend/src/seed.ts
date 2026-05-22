import bcrypt from 'bcryptjs';
import prisma from './prisma';

async function main() {
  console.log('Starting database seeding...');

  // Check if users already exist
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log('Database already has data. Skipping seed.');
    return;
  }

  // Create Users
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const memberPasswordHash = await bcrypt.hash('member123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'System Admin',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const member1 = await prisma.user.create({
    data: {
      email: 'member1@example.com',
      name: 'John Member',
      passwordHash: memberPasswordHash,
      role: 'MEMBER',
    },
  });

  const member2 = await prisma.user.create({
    data: {
      email: 'member2@example.com',
      name: 'Jane Member',
      passwordHash: memberPasswordHash,
      role: 'MEMBER',
    },
  });

  console.log('Seeded users:');
  console.log(`- Admin: admin@example.com (admin123)`);
  console.log(`- Member 1: member1@example.com (member123)`);
  console.log(`- Member 2: member2@example.com (member123)`);

  // Create Projects
  const project1 = await prisma.project.create({
    data: {
      name: 'Alpha Website Redesign',
      description: 'Complete overhaul of the corporate marketing website, adding a modern dark mode and responsive layouts.',
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: 'ADMIN' },
          { userId: member1.id, role: 'MEMBER' },
          { userId: member2.id, role: 'MEMBER' },
        ],
      },
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Beta Mobile Application',
      description: 'Development of the iOS and Android companion app using React Native.',
      ownerId: member1.id,
      members: {
        create: [
          { userId: member1.id, role: 'ADMIN' },
          { userId: member2.id, role: 'MEMBER' },
        ],
      },
    },
  });

  console.log('Seeded projects:');
  console.log(`- Alpha Website Redesign (Owner: Admin)`);
  console.log(`- Beta Mobile Application (Owner: John Member)`);

  // Create Tasks for Project 1 (Website Redesign)
  const now = new Date();
  const pastDate = new Date();
  pastDate.setDate(now.getDate() - 5); // 5 days ago (overdue)
  const futureDate1 = new Date();
  futureDate1.setDate(now.getDate() + 3); // 3 days in future
  const futureDate2 = new Date();
  futureDate2.setDate(now.getDate() + 10); // 10 days in future

  await prisma.task.createMany({
    data: [
      {
        title: 'Design UI/UX Wireframes',
        description: 'Create high-fidelity wireframes in Figma for landing, dashboard, and settings pages.',
        status: 'DONE',
        priority: 'HIGH',
        dueDate: pastDate,
        projectId: project1.id,
        assignedToId: member1.id,
        creatorId: admin.id,
      },
      {
        title: 'Setup Backend Server & DB Schema',
        description: 'Configure Node Express server, write Prisma schema models, and set up local SQLite database connection.',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        dueDate: futureDate1,
        projectId: project1.id,
        assignedToId: member2.id,
        creatorId: admin.id,
      },
      {
        title: 'Implement JWT Authentication & RBAC',
        description: 'Build user signup/login endpoints with security checks and express middleware roles (Admin/Member).',
        status: 'REVIEW',
        priority: 'MEDIUM',
        dueDate: futureDate1,
        projectId: project1.id,
        assignedToId: member1.id,
        creatorId: admin.id,
      },
      {
        title: 'Deploy Staging Instance',
        description: 'Configure Railway service and deploy database and app. Task is overdue!',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: pastDate,
        projectId: project1.id,
        assignedToId: member2.id,
        creatorId: admin.id,
      },
      {
        title: 'Write API Documentation & Endpoints Tests',
        description: 'Create Swagger spec or markdown documentation for auth, project, and task REST API endpoints.',
        status: 'TODO',
        priority: 'LOW',
        dueDate: futureDate2,
        projectId: project1.id,
        assignedToId: null,
        creatorId: admin.id,
      },
    ],
  });

  // Create Tasks for Project 2 (Mobile App)
  await prisma.task.createMany({
    data: [
      {
        title: 'Configure React Native Navigation',
        description: 'Set up Stack and Tab routing using React Navigation version 6.',
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        dueDate: futureDate1,
        projectId: project2.id,
        assignedToId: member1.id,
        creatorId: member1.id,
      },
      {
        title: 'Research Push Notifications Service',
        description: 'Compare Firebase Cloud Messaging (FCM) vs Expo Push Notifications and draft comparison document.',
        status: 'TODO',
        priority: 'LOW',
        dueDate: futureDate2,
        projectId: project2.id,
        assignedToId: member2.id,
        creatorId: member1.id,
      },
    ],
  });

  console.log('Seeded tasks successfully!');
  console.log('Database seeding complete.');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
