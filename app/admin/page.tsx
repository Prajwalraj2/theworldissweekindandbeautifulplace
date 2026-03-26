import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FolderTree, Video, Upload, Settings } from 'lucide-react';

async function getStats() {
  const [categoryCount, videoCount, publishedVideoCount] = await Promise.all([
    prisma.category.count({ where: { isActive: true } }),
    prisma.video.count(),
    prisma.video.count({ where: { status: 'READY', publishedAt: { not: null } } }),
  ]);

  return { categoryCount, videoCount, publishedVideoCount };
}

export default async function AdminDashboard() {
  const stats = await getStats();

  return (
    <div className="min-h-screen bg-gray-50">
      
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-amber-500 to-blue-500">
                <span className="text-sm font-bold text-white">S</span>
              </div>
            </Link>
            <span className="text-lg font-semibold text-gray-900">Admin Dashboard</span>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm">
              View Site
            </Button>
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="mb-8 text-2xl font-bold text-gray-900">Dashboard</h1>

        {/* Stats */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Categories</CardDescription>
              <CardTitle className="text-3xl">{stats.categoryCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Videos</CardDescription>
              <CardTitle className="text-3xl">{stats.videoCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Published Videos</CardDescription>
              <CardTitle className="text-3xl">{stats.publishedVideoCount}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Quick actions */}
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {/* Categories */}
          <Link href="/admin/categories">
            <Card className="cursor-pointer transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100">
                  <FolderTree className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Categories</h3>
                  <p className="text-sm text-gray-500">Manage categories</p>
                </div>
              </CardContent>
            </Card>
          </Link>


          {/* Videos */}
          <Link href="/admin/videos">
            <Card className="cursor-pointer transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
                  <Video className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Videos</h3>
                  <p className="text-sm text-gray-500">Manage videos</p>
                </div>
              </CardContent>
            </Card>
          </Link>


          {/* Upload Video */}
          <Link href="/admin/videos/upload">
            <Card className="cursor-pointer transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
                  <Upload className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Upload Video</h3>
                  <p className="text-sm text-gray-500">Add new content</p>
                </div>
              </CardContent>
            </Card>
          </Link>


          {/* Settings */}
          <Link href="/admin/settings">
            <Card className="cursor-pointer transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
                  <Settings className="h-6 w-6 text-gray-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Settings</h3>
                  <p className="text-sm text-gray-500">Configure app</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Info */}
        <div className="mt-8 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <h3 className="font-medium text-blue-900">Getting Started</h3>
          <p className="mt-1 text-sm text-blue-700">
            Welcome to the admin panel! Start by creating categories, then upload videos and assign them to categories.
            Videos will appear on the public site once they are processed and published.
          </p>
        </div>
      </main>
    </div>
  );
}
