import { Search, Bell, Settings, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { TickerSearch } from './TickerSearch';

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4">
      {/* Logo */}
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-primary">
          Nexus
        </h1>
        <span className="text-xs text-muted-foreground">
          Stock Analysis
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-md mx-8">
        <TickerSearch />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" title="Notifications">
          <Bell className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" title="Settings">
          <Settings className="h-5 w-5" />
        </Button>
        
        <div className="flex items-center gap-2 ml-2 pl-2 border-l">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium hidden md:inline">
              {user?.name ?? 'User'}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
