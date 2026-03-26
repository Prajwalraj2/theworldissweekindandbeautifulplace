'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        
        
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-amber-500 to-blue-500">
            <span className="text-lg font-bold text-white">S</span>
          </div>
          <span className="hidden text-lg font-semibold text-gray-900 sm:block">
            Sweet Kind Beautiful
          </span>
        </Link>

        
        
        {/* Search */}
        <div className="flex flex-1 items-center justify-end gap-4">
          
          {/* Search form */}
          {isSearchOpen ? (
            <form onSubmit={handleSearch} className="flex flex-1 items-center gap-2 sm:max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search videos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-full border border-gray-300 bg-gray-50 pl-10 pr-4 text-sm focus:border-gray-400 focus:outline-none focus:ring-0"
                  autoFocus
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(false);
                  setSearchQuery('');
                }}
                className="p-2 text-gray-500 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </form>
          ) : (
            <>
              {/* Search button */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100"
                aria-label="Search"
              >
                <Search className="h-5 w-5 text-gray-600" />
              </button>
              <Link href="/admin">

              {/* Admin button */}
                <Button variant="outline" size="sm">
                  Admin
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
