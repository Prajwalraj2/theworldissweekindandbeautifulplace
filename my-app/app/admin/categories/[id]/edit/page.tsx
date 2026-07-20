import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { CategoryForm } from '@/components/admin/category-form';

interface EditCategoryPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCategoryPage({ params }: EditCategoryPageProps) {
  const { id } = await params;
  
  const category = await prisma.category.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      order: true,
    },
  });

  if (!category) {
    notFound();
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <CategoryForm
        initialData={category}
        isEditing
      />
    </div>
  );
}
