import React, { useEffect } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { useAppStore } from './store/useAppStore';
import { Sidebar } from './components/Sidebar';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { Attendance } from './components/Attendance';
import { Employees } from './components/Employees';
import { Payroll } from './components/Payroll';
import { Reports } from './components/Reports';
import { Audit } from './components/Audit';
import { Toaster } from './components/ui/sonner';
import { Menu, Moon, Sun } from 'lucide-react';
import { ModuleId, Permission } from './types';
import { LocalStorageService } from './lib/localStorage';

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'arje_theme';

function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return sessionStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
}

function ThemeToggle({ theme, setTheme }: { theme: ThemeMode; setTheme: (theme: ThemeMode) => void }) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors"
      aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
      title={isDark ? 'Modo claro' : 'Modo oscuro'}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export default function App() {
  const { isAuthenticated, restoreSession, tenant } = useAuthStore();
  const { currentModule, setCurrentModule, setSidebarOpen, setActiveTenant, hasPermission } = useAppStore();
  const [theme, setThemeState] = React.useState<ThemeMode>(() => getStoredTheme());

  const setTheme = React.useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
    sessionStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  }, []);

  useEffect(() => {
    LocalStorageService.clearLegacyPersistentData();
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    // Restore session on app load
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (isAuthenticated && tenant) {
      setActiveTenant(tenant.id);
    }
  }, [isAuthenticated, setActiveTenant, tenant]);

  useEffect(() => {
    const modulePermissions: Record<ModuleId, Permission> = {
      dashboard: 'dashboard:view',
      empleados: 'employees:read',
      asistencia: 'attendance:read',
      nomina: 'payroll:read',
      reportes: 'reports:read',
      auditoria: 'audit:read',
    };

    if (!hasPermission(modulePermissions[currentModule])) {
      setCurrentModule('dashboard');
    }
  }, [currentModule, hasPermission, setCurrentModule]);

  if (!isAuthenticated) {
    return (
      <>
        <Login />
        <Toaster position="top-right" theme={theme} />
      </>
    );
  }

  const renderModule = () => {
    switch (currentModule) {
      case 'dashboard':
        return <Dashboard />;
      case 'empleados':
        return <Employees />;
      case 'asistencia':
        return <Attendance />;
      case 'nomina':
        return <Payroll />;
      case 'reportes':
        return <Reports />;
      case 'auditoria':
        return <Audit />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden relative">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-muted rounded-md"
            >
              <Menu className="w-6 h-6 text-primary" />
            </button>
            <span className="font-black text-primary tracking-tighter uppercase text-sm">Arjé System</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <div className="px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-black uppercase tracking-widest">
              {currentModule}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            <div className="hidden lg:flex justify-end mb-4">
              <ThemeToggle theme={theme} setTheme={setTheme} />
            </div>
            {renderModule()}
          </div>
        </main>
      </div>
      <Toaster position="top-right" theme={theme} />
    </div>
  );
}
