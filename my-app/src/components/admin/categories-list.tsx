'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { DeleteCategoryDialog } from './delete-category-dialog';

interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  _count: {
    videos: number;
    children: number;
  };
  children: Array<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    _count: {
      videos: number;
    };
    children: Array<{
      id: string;
      name: string;
      slug: string;
      isActive: boolean;
    }>;
  }>;
}

interface CategoriesListProps {
  categories: Category[];
}

export function CategoriesList({ categories }: CategoriesListProps) {
  const [deleteCategory, setDeleteCategory] = useState<{
    id: string;
    name: string;
    _count?: { videos: number; children: number };
  } | null>(null);

  return (
    <>
      <div className="space-y-4">
        {categories.map((category) => (
          <Card key={category.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                  <Badge variant={category.isActive ? 'default' : 'secondary'}>
                    {category.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <span>{category._count.videos} videos</span>
                    <span>•</span>
                    <span>{category._count.children} subcategories</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link href={`/admin/categories/${category.id}/edit`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600"
                      onClick={() => setDeleteCategory({
                        id: category.id,
                        name: category.name,
                        _count: category._count,
                      })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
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
                        <div className="flex items-center gap-4">
                          <span className="text-sm text-gray-500">{child._count.videos} videos</span>
                          <div className="flex items-center gap-1">
                            <Link href={`/admin/categories/${child.id}/edit`}>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-red-500 hover:bg-red-50 hover:text-red-600"
                              onClick={() => setDeleteCategory({
                                id: child.id,
                                name: child.name,
                                _count: { videos: child._count.videos, children: child.children.length },
                              })}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      {child.children.length > 0 && (
                        <div className="ml-6 space-y-1 border-l border-gray-100 pl-4">
                          {child.children.map((grandchild) => (
                            <div
                              key={grandchild.id}
                              className="flex items-center justify-between rounded p-1.5 text-sm hover:bg-gray-50"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-gray-600">{grandchild.name}</span>
                                {!grandchild.isActive && (
                                  <Badge variant="secondary" className="text-xs">
                                    Inactive
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <Link href={`/admin/categories/${grandchild.id}/edit`}>
                                  <Button variant="ghost" size="icon" className="h-6 w-6">
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                </Link>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-red-500 hover:bg-red-50 hover:text-red-600"
                                  onClick={() => setDeleteCategory({
                                    id: grandchild.id,
                                    name: grandchild.name,
                                    _count: { videos: 0, children: 0 },
                                  })}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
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

      {deleteCategory && (
        <DeleteCategoryDialog
          open={!!deleteCategory}
          onOpenChange={(open) => !open && setDeleteCategory(null)}
          category={deleteCategory}
        />
      )}
    </>
  );
}
