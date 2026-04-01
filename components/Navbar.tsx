'use client';

import { useEffect, useState } from 'react';
import { User, getUserTokens } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Home, Flame, LogOut, Moon, Sun, Trophy, PartyPopper, LayoutDashboard, Ticket } from 'lucide-react';
import { useTheme } from 'next-themes';

type PageView = 'home' | 'reported' | 'leaderboard' | 'wallofwins' | 'government' | 'auth' | 'tokens';

interface NavbarProps {
  user: User;
  onLogout: () => void;
  pageView: PageView;
  onPageChange: (view: PageView) => void;
}

export default function Navbar({ user, onLogout, pageView, onPageChange }: NavbarProps) {
  const { theme, setTheme } = useTheme();
  const isWorker = user.role === 'worker';
  const [tokenCount, setTokenCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadTokens = async () => {
      if (!isWorker) {
        if (!cancelled) {
          setTokenCount(0);
        }
        return;
      }

      const tokens = await getUserTokens(user.id);
      if (!cancelled) {
        setTokenCount(tokens.length);
      }
    };

    void loadTokens();

    return () => {
      cancelled = true;
    };
  }, [isWorker, pageView, user.id]);

  const citizenNavItems: { view: PageView; icon: React.ReactNode; label: string }[] = [
    { view: 'home', icon: <Home className="h-4 w-4" />, label: 'Home' },
    { view: 'reported', icon: <Flame className="h-4 w-4" />, label: 'Reported' },
    { view: 'leaderboard', icon: <Trophy className="h-4 w-4" />, label: 'Leaderboard' },
    { view: 'wallofwins', icon: <PartyPopper className="h-4 w-4" />, label: 'Wall of Wins' },
  ];

  const workerNavItems: { view: PageView; icon: React.ReactNode; label: string }[] = [
    { view: 'government', icon: <LayoutDashboard className="h-4 w-4" />, label: 'Dashboard' },
    { view: 'leaderboard', icon: <Trophy className="h-4 w-4" />, label: 'Leaderboard' },
    { view: 'wallofwins', icon: <PartyPopper className="h-4 w-4" />, label: 'Wall of Wins' },
  ];

  const navItems = isWorker ? workerNavItems : citizenNavItems;

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-card shadow-sm">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-14 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-xl shadow-md">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
                <rect width="36" height="36" rx="10" fill="url(#navLogoGrad)" />
                <defs>
                  <linearGradient id="navLogoGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF6B35" />
                    <stop offset="100%" stopColor="#C62828" />
                  </linearGradient>
                </defs>
                <rect x="8" y="14" width="8" height="14" rx="1.5" fill="white" opacity="0.9" />
                <rect x="20" y="10" width="8" height="18" rx="1.5" fill="white" opacity="0.9" />
                <rect x="10" y="17" width="3" height="3" rx="0.5" fill="#FF6B35" />
                <rect x="14" y="17" width="1" height="3" rx="0.5" fill="#FF6B35" />
                <rect x="22" y="13" width="3" height="3" rx="0.5" fill="#FF6B35" />
                <rect x="22" y="19" width="3" height="3" rx="0.5" fill="#FF6B35" />
                <polygon points="4,20 8,22 8,26 4,28" fill="white" opacity="0.85" />
                <rect x="2" y="21" width="3" height="6" rx="1" fill="white" opacity="0.7" />
                <rect x="4" y="28" width="28" height="2" rx="1" fill="white" opacity="0.5" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base font-bold leading-tight text-foreground">Community Portal</h1>
              {isWorker && (
                <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-500">
                  Worker
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {navItems.map(item => (
              <Button
                key={item.view}
                variant={pageView === item.view ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onPageChange(item.view)}
                className={`gap-2 ${
                  pageView === item.view
                    ? isWorker
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'hover:bg-muted'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </Button>
            ))}

            {isWorker && (
              <Button
                variant={pageView === 'tokens' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => onPageChange('tokens')}
                className={`relative gap-2 ${
                  pageView === 'tokens' ? 'bg-yellow-500 text-black hover:bg-yellow-600' : 'hover:bg-muted'
                }`}
              >
                <Ticket className="h-4 w-4" />
                <span className="hidden sm:inline">My Tokens</span>
                {tokenCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-yellow-500 px-1 text-[10px] font-bold leading-none text-black">
                    {tokenCount}
                  </span>
                )}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="hover:bg-muted"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <div className={`hidden items-center gap-2 rounded-md px-3 py-1 md:flex ${isWorker ? 'bg-blue-500/10' : 'bg-muted'}`}>
              <div className={`flex h-6 w-6 items-center justify-center overflow-hidden rounded-full ${isWorker ? 'bg-blue-600' : 'bg-primary'}`}>
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <span className="text-sm font-medium text-foreground">{user.name}</span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onLogout}
              className="gap-2 hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
