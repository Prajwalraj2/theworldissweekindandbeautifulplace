import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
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
  console.log('✅ Created admin user:', admin.email);

  // Create root categories
  const categories = [
    { name: 'Animal Love', slug: 'animal-love', order: 1 },
    { name: 'Kindness & Humanity', slug: 'kindness-humanity', order: 2 },
    { name: 'Never Give Up', slug: 'never-give-up', order: 3 },
    { name: 'Life Lessons', slug: 'life-lessons', order: 4 },
    { name: 'Positivity', slug: 'positivity', order: 5 },
    { name: 'Beautiful Places', slug: 'beautiful-places', order: 6 },
    { name: 'Lion Attitude', slug: 'lion-attitude', order: 7 },
    { name: 'What Excuse You Have', slug: 'what-excuse-you-have', order: 8 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Created root categories');

  // Create subcategories for Animal Love
  const animalLove = await prisma.category.findUnique({
    where: { slug: 'animal-love' },
  });

  if (animalLove) {
    const animalSubcategories = [
      { name: 'Dogs', slug: 'dogs', parentId: animalLove.id, order: 1 },
      { name: 'Cats', slug: 'cats', parentId: animalLove.id, order: 2 },
      { name: 'Wildlife', slug: 'wildlife', parentId: animalLove.id, order: 3 },
      { name: 'Animal Rescue', slug: 'animal-rescue', parentId: animalLove.id, order: 4 },
      { name: 'Animals Helping Animals', slug: 'animals-helping-animals', parentId: animalLove.id, order: 5 },
    ];

    for (const subcat of animalSubcategories) {
      await prisma.category.upsert({
        where: { slug: subcat.slug },
        update: {},
        create: subcat,
      });
    }
    console.log('✅ Created Animal Love subcategories');
  }

  // Create subcategories for Beautiful Places
  const beautifulPlaces = await prisma.category.findUnique({
    where: { slug: 'beautiful-places' },
  });

  if (beautifulPlaces) {
    const countries = [
      { name: 'India', slug: 'india', parentId: beautifulPlaces.id, order: 1 },
      { name: 'USA', slug: 'usa', parentId: beautifulPlaces.id, order: 2 },
      { name: 'Japan', slug: 'japan', parentId: beautifulPlaces.id, order: 3 },
      { name: 'Switzerland', slug: 'switzerland', parentId: beautifulPlaces.id, order: 4 },
      { name: 'Russia', slug: 'russia', parentId: beautifulPlaces.id, order: 5 },
    ];

    for (const country of countries) {
      await prisma.category.upsert({
        where: { slug: country.slug },
        update: {},
        create: country,
      });
    }
    console.log('✅ Created Beautiful Places subcategories');

    // Create state subcategories for India
    const india = await prisma.category.findUnique({
      where: { slug: 'india' },
    });

    if (india) {
      const states = [
        { name: 'Rajasthan', slug: 'rajasthan', parentId: india.id, order: 1 },
        { name: 'Kerala', slug: 'kerala', parentId: india.id, order: 2 },
        { name: 'Himachal Pradesh', slug: 'himachal-pradesh', parentId: india.id, order: 3 },
        { name: 'Goa', slug: 'goa', parentId: india.id, order: 4 },
        { name: 'Kashmir', slug: 'kashmir', parentId: india.id, order: 5 },
      ];

      for (const state of states) {
        await prisma.category.upsert({
          where: { slug: state.slug },
          update: {},
          create: state,
        });
      }
      console.log('✅ Created India state subcategories');
    }
  }

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
