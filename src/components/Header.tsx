'use client';

import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { LogOut, Users, LayoutDashboard, UserCog, Download } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Header() {
  const pathname = usePathname();
  const { username, role, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out successfully');
    window.location.href = '/login';
  };

  const navItems = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/customers', label: 'Customers', icon: Users },
  ];

  if (role === 'admin') {
    navItems.push({ href: '/settings', label: 'Settings', icon: UserCog });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Users className="h-6 w-6 text-violet-400" />
            <span className="text-lg font-semibold text-white">CRM Pro</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/api/export" target="_blank">
            <Button size="sm" variant="outline" className="border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700">
              <Download className="mr-1.5 h-4 w-4" />
              Export CSV
            </Button>
          </Link>
          <span className="hidden sm:inline text-sm text-zinc-300">
            Hi, <span className="font-medium text-white">{username}</span>
            <span className="ml-1 text-xs text-zinc-500">({role})</span>
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={handleLogout}
            className="border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700"
          >
            <LogOut className="mr-1.5 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>
    </header>
  );
}