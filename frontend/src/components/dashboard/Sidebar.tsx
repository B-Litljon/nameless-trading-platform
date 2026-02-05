import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Star, TrendingUp, BarChart3, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WatchlistPanel } from '@/components/watchlist/WatchlistPanel';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: TrendingUp, label: 'Markets', path: '/markets' },
  { icon: BarChart3, label: 'Screener', path: '/screener' },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="flex w-64 flex-col border-r bg-card">
      {/* Navigation */}
      <nav className="p-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="mx-2 border-t" />

      {/* Watchlist */}
      <div className="flex-1 overflow-hidden">
        <WatchlistPanel />
      </div>
    </aside>
  );
}
