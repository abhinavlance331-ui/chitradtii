'use client';

import { useEffect, useState } from 'react';
import { getCurrentUser, initializeDB, logoutUser, User } from '@/lib/db';
import AuthPage from '@/components/AuthPage';
import HomePage from '@/components/HomePage';
import ReportedPostsPage from '@/components/ReportedPostsPage';
import GovernmentDashboard from '@/components/GovernmentDashboard';
import Leaderboard from '@/components/Leaderboard';
import WallOfWins from '@/components/WallOfWins';
import TokenWallet from '@/components/TokenWallet';
import Navbar from '@/components/Navbar';
import { signOutFirebaseUser } from '@/lib/firebase-auth';
import { Toaster } from 'sonner';

type PageView = 'home' | 'reported' | 'leaderboard' | 'wallofwins' | 'government' | 'auth' | 'tokens';

export default function Page() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [pageView, setPageView] = useState<PageView>('home');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadSession = async () => {
      await initializeDB();
      const user = await getCurrentUser();

      if (cancelled) {
        return;
      }

      setCurrentUser(user);
      setPageView(user?.role === 'worker' ? 'government' : 'home');
      setHydrated(true);
    };

    void loadSession();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!hydrated) return null;

  const handleLogout = () => {
    logoutUser();
    void signOutFirebaseUser().catch(() => undefined);
    setCurrentUser(null);
    setPageView('home');
  };

  const handleLogin = async () => {
    const user = await getCurrentUser();
    setCurrentUser(user);
    setPageView(user?.role === 'worker' ? 'government' : 'home');
  };

  const refreshPosts = () => undefined;

  const handlePageChange = (view: PageView) => {
    if (!currentUser) return;

    if (currentUser.role === 'worker' && (view === 'home' || view === 'reported')) return;
    if (currentUser.role === 'user' && (view === 'government' || view === 'tokens')) return;

    setPageView(view);
  };

  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-right" richColors />
      <Navbar
        user={currentUser}
        onLogout={handleLogout}
        pageView={pageView}
        onPageChange={handlePageChange}
      />
      <main>
        {pageView === 'home' && currentUser.role === 'user' && (
          <HomePage user={currentUser} onPostsChange={refreshPosts} />
        )}
        {pageView === 'reported' && currentUser.role === 'user' && (
          <ReportedPostsPage user={currentUser} onPostsChange={refreshPosts} />
        )}

        {pageView === 'government' && currentUser.role === 'worker' && (
          <GovernmentDashboard />
        )}
        {pageView === 'tokens' && currentUser.role === 'worker' && (
          <TokenWallet user={currentUser} />
        )}

        {pageView === 'leaderboard' && <Leaderboard />}
        {pageView === 'wallofwins' && <WallOfWins />}
      </main>
    </div>
  );
}
