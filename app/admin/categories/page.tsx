import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, ChevronRight, FolderTree } from 'lucide-react';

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
          <div className="space-y-4">
            {categories.map((category) => (
              <Card key={category.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg">{category.name}</CardTitle>
                      <Badge variant={category.isActive ? 'success' : 'secondary'}>
                        {category.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <span>{category._count.videos} videos</span>
                      <span>•</span>
                      <span>{category._count.children} subcategories</span>
                    </div>
                  </div>
                </CardHeader>
                {category.children.length > 0 && (
                  <CardContent className="pt-0">
                    <div className="ml-4 space-y-2 border-l-2 border-gray-100 pl-4">
                      {category.children.map((child) => (
                        <div key={child.id}>
                          <div className="flex items-center justify-between rounded-lg p-2 hover:bg-gray-50">
                            <div className="flex items-center gap-2">
                              <ChevronRight className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-gray-700">{child.name}</span>
                              {!child.isActive && (
                                <Badge variant="secondary" className="text-xs">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                            <span className="text-sm text-gray-500">{child._count.videos} videos</span>
                          </div>
                          {child.children.length > 0 && (
                            <div className="ml-6 space-y-1 border-l border-gray-100 pl-4">
                              {child.children.map((grandchild) => (
                                <div
                                  key={grandchild.id}
                                  className="flex items-center justify-between rounded p-1 text-sm hover:bg-gray-50"
                                >
                                  <span className="text-gray-600">{grandchild.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
