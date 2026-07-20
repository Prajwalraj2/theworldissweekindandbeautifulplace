import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding...');

  // First admin (change the password after first login in a real environment).
  const hashedPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      hashedPassword,
      role: UserRole.ADMIN,
    },
  });
  console.log('✅ Admin user:', admin.email, '(password: admin123)');

  // Root categories
  const roots = [
    { name: 'Animal Love', slug: 'animal-love', order: 1 },
    { name: 'Kindness & Humanity', slug: 'kindness-humanity', order: 2 },
    { name: 'Never Give Up', slug: 'never-give-up', order: 3 },
    { name: 'Life Lessons', slug: 'life-lessons', order: 4 },
    { name: 'Positivity', slug: 'positivity', order: 5 },
    { name: 'Beautiful Places', slug: 'beautiful-places', order: 6 },
    { name: 'Lion Attitude', slug: 'lion-attitude', order: 7 },
    { name: 'What Excuse You Have', slug: 'what-excuse-you-have', order: 8 },
  ];
  for (const c of roots) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  console.log(`✅ Seeded ${roots.length} root categories`);

  console.log('🎉 Seeding complete');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
