import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-auto border-t bg-white py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          
          {/* Logo and Name*/}
          
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-amber-500 to-blue-500">
              <span className="text-sm font-bold text-white">S</span>
            </div>
            <span className="text-sm font-medium text-gray-600">Sweet Kind Beautiful</span>
          </div>

          {/* About, Privacy, Terms, Contact links */}

          <nav className="flex gap-6 text-sm text-gray-500">
            <Link href="/about" className="hover:text-gray-900">
              About
            </Link>
            <Link href="/privacy" className="hover:text-gray-900">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gray-900">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-gray-900">
              Contact
            </Link>
          </nav>

          {/* Copyright */}
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
