import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus, FolderTree } from 'lucide-react';
import { CategoriesList } from '@/components/admin/categories-list';

async function getCategoriesWithCounts() {
  const categories = await prisma.category.findMany({
    where: { parentId: null },
    orderBy: { order: 'asc' },
    include: {
      children: {
        orderBy: { order: 'asc' },
        include: {
          children: {
            orderBy: { order: 'asc' },
            select: {
              id: true,
              name: true,
              slug: true,
              isActive: true,
            },
          },
          _count: { select: { videos: true } },
        },
      },
      _count: { select: { videos: true, children: true } },
    },
  });

  return categories;
}

export default async function AdminCategoriesPage() {
  const categories = await getCategoriesWithCounts();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-gray-500 hover:text-gray-700">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className="text-lg font-semibold text-gray-900">Categories</span>
          </div>
          <Link href="/admin/categories/new">
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        {categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <FolderTree className="mb-4 h-16 w-16 text-gray-300" />
            <h2 className="text-xl font-semibold text-gray-900">No categories yet</h2>
            <p className="mt-2 text-gray-500">Create your first category to get started</p>
            <Link href="/admin/categories/new" className="mt-4">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </Link>
          </div>
        ) : (
          <CategoriesList categories={categories} />
        )}
      </main>
    </div>
  );
}
