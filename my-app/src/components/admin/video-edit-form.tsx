'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Loader2, Video, CheckCircle, Clock, XCircle } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

interface VideoData {
  id: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  status: string;
  duration: number | null;
  categoryIds: string[];
}

interface VideoEditFormProps {
  video: VideoData;
  categories: Category[];
}

const statusConfig: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  PENDING: { label: 'Pending', icon: Clock, color: 'text-gray-600', bg: 'bg-gray-100' },
  PROCESSING: { label: 'Processing', icon: Loader2, color: 'text-yellow-600', bg: 'bg-yellow-100' },
  READY: { label: 'Ready', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
  FAILED: { label: 'Failed', icon: XCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ARCHIVED: { label: 'Archived', icon: Clock, color: 'text-gray-400', bg: 'bg-gray-100' },
};

export function VideoEditForm({ video, categories }: VideoEditFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(video.categoryIds);

  const status = statusConfig[video.status] || statusConfig.PENDING;
  const StatusIcon = status.icon;

  function handleCategoryToggle(categoryId: string) {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch(`/api/admin/videos/${video.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: description || null,
          categoryIds: selectedCategories,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update video');
      }

      router.push('/admin/videos');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update video');
    } finally {
      setIsLoading(false);
    }
  }

  const rootCategories = categories.filter((c) => !c.parentId);
  const getChildren = (parentId: string) => categories.filter((c) => c.parentId === parentId);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-4 px-4">
          <Link href="/admin/videos">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <span className="text-lg font-semibold">Edit Video</span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-md bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Video Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-6">
                <div className="relative h-32 w-56 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Video className="h-10 w-10 text-gray-400" />
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${status.bg}`}>
                    <StatusIcon
                      className={`h-4 w-4 ${status.color} ${video.status === 'PROCESSING' ? 'animate-spin' : ''}`}
                    />
                    <span className={`text-sm font-medium ${status.color}`}>{status.label}</span>
                  </div>
                  {video.duration && (
                    <p className="text-sm text-gray-500">
                      Duration: {formatDuration(video.duration)}
                    </p>
                  )}
                  {video.videoUrl && (
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      View video file
                    </a>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Video Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter video title"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                  disabled={isLoading}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {rootCategories.map((category) => (
                  <div key={category.id}>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={category.id}
                        checked={selectedCategories.includes(category.id)}
                        onCheckedChange={() => handleCategoryToggle(category.id)}
                        disabled={isLoading}
                      />
                      <Label htmlFor={category.id} className="font-medium">
                        {category.name}
                      </Label>
                    </div>

                    {getChildren(category.id).length > 0 && (
                      <div className="ml-6 mt-2 space-y-2">
                        {getChildren(category.id).map((child) => (
                          <div key={child.id}>
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={child.id}
                                checked={selectedCategories.includes(child.id)}
                                onCheckedChange={() => handleCategoryToggle(child.id)}
                                disabled={isLoading}
                              />
                              <Label htmlFor={child.id}>{child.name}</Label>
                            </div>

                            {getChildren(child.id).length > 0 && (
                              <div className="ml-6 mt-2 space-y-2">
                                {getChildren(child.id).map((grandchild) => (
                                  <div key={grandchild.id} className="flex items-center gap-2">
                                    <Checkbox
                                      id={grandchild.id}
                                      checked={selectedCategories.includes(grandchild.id)}
                                      onCheckedChange={() => handleCategoryToggle(grandchild.id)}
                                      disabled={isLoading}
                                    />
                                    <Label htmlFor={grandchild.id}>{grandchild.name}</Label>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {rootCategories.length === 0 && (
                  <p className="text-sm text-gray-500">No categories available.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-4">
            <Button type="submit" disabled={isLoading || !title}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
            <Link href="/admin/videos">
              <Button type="button" variant="outline" disabled={isLoading}>
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </main>
    </div>
  );
}
