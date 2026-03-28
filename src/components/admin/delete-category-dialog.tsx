'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, AlertTriangle } from 'lucide-react';

interface DeleteCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: {
    id: string;
    name: string;
    _count?: {
      videos: number;
      children: number;
    };
  };
}

export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
}: DeleteCategoryDialogProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const hasChildren = (category._count?.children || 0) > 0;
  const hasVideos = (category._count?.videos || 0) > 0;
  const canDelete = !hasChildren && !hasVideos;

  async function handleDelete() {
    setError('');
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to delete category');
        return;
      }

      onOpenChange(false);
      router.refresh();
    } catch {
      setError('Failed to delete category. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Delete Category
          </DialogTitle>
          <DialogDescription>
            Are you sure you want to delete &quot;{category.name}&quot;?
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {!canDelete && (
          <div className="rounded-md bg-yellow-50 p-4 text-sm">
            <p className="font-medium text-yellow-800">Cannot delete this category:</p>
            <ul className="mt-2 list-inside list-disc text-yellow-700">
              {hasChildren && (
                <li>Has {category._count?.children} subcategories</li>
              )}
              {hasVideos && (
                <li>Has {category._count?.videos} videos</li>
              )}
            </ul>
            <p className="mt-2 text-yellow-700">
              Please remove or reassign these items first.
            </p>
          </div>
        )}

        {canDelete && (
          <p className="text-sm text-gray-600">
            This action cannot be undone.
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting || !canDelete}
          >
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
