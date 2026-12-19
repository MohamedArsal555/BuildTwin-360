import { Outlet, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ToastViewport } from '@/design-system/components/Toast/Toast';
import { ErrorBoundary } from '@/design-system/components/ErrorBoundary/ErrorBoundary';

export function AppShell() {
  const location = useLocation();
  const isDashboard = location.pathname.includes('/dashboard') || location.pathname === '/';
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(min-width: 768px)').matches;
    }
    return true;
  });

  const closeMobileSidebar = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      setSidebarOpen(false);
    }
  };

  // Close mobile sidebar whenever route changes
  useEffect(() => {
    closeMobileSidebar();
  }, [location.pathname]);

  // Keep sidebar state in sync with screen size / orientation changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleMediaChange = (e) => {
      setSidebarOpen(e.matches);
    };

    if (mq.addEventListener) {
      mq.addEventListener('change', handleMediaChange);
      return () => mq.removeEventListener('change', handleMediaChange);
    } else {
      mq.addListener(handleMediaChange);
      return () => mq.removeListener(handleMediaChange);
    }
  }, []);

  return (
    <div className="flex h-screen min-h-[100dvh] bg-surface-subtle overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((open) => !open)}
        onNavigate={closeMobileSidebar}
      />
      <div className="flex flex-1 flex-col overflow-hidden bg-surface-subtle min-w-0">
        <Topbar onMenuToggle={() => setSidebarOpen((open) => !open)} />
        <main className={`flex-1 overflow-y-auto ${isDashboard ? 'p-0 overflow-hidden bg-white' : 'bg-surface-subtle p-3 sm:p-5 lg:p-6 pb-[max(1.5rem,var(--sab))]'}`}>
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      <ToastViewport />
    </div>
  );
}

export default AppShell;
