import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Clock, 
  DollarSign, 
  BarChart3, 
  LogOut,
  X,
  ShieldCheck
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { cn } from '../lib/utils';
import { BrandMark } from './BrandMark';
import { ModuleId, Permission } from '../types';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: any;
  permission: Permission;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard:view' },
  { id: 'empleados', label: 'Empleados', icon: Users, permission: 'employees:read' },
  { id: 'asistencia', label: 'Asistencia', icon: Clock, permission: 'attendance:read' },
  { id: 'nomina', label: 'Nómina', icon: DollarSign, permission: 'payroll:read' },
  { id: 'reportes', label: 'Reportes', icon: BarChart3, permission: 'reports:read' },
  { id: 'auditoria', label: 'Auditoría', icon: ShieldCheck, permission: 'audit:read' },
];

export function Sidebar() {
  const { currentModule, setCurrentModule, isSidebarOpen, setSidebarOpen, activeTenant, hasPermission } = useAppStore();
  const { empleado, logout } = useAuthStore();

  const filteredItems = navItems.filter(item => 
    hasPermission(item.permission)
  );

  const handleModuleClick = (moduleId: ModuleId) => {
    setCurrentModule(moduleId);
    // Auto-close on mobile after selection
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={cn(
          "fixed inset-0 bg-black/60 z-40 transition-opacity duration-300 lg:hidden",
          isSidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 w-64 bg-sidebar text-sidebar-foreground flex flex-col h-screen border-r border-sidebar-border z-50 transition-transform duration-300 transform",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="p-6 border-b border-sidebar-border flex flex-col items-center relative">
          {/* Close button for mobile */}
          <button 
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden absolute top-4 right-4 p-1 hover:bg-sidebar-accent rounded-md"
          >
            <X className="w-5 h-5" />
          </button>

          <BrandMark className="mb-2" compact useLogoImage />
          <p className="text-[10px] opacity-50 uppercase tracking-widest font-bold">Management System</p>
          <p className="mt-1 max-w-full truncate text-[10px] font-bold uppercase tracking-widest text-primary">
            {activeTenant.name}
          </p>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {filteredItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleModuleClick(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                currentModule === item.id 
                  ? "bg-primary text-primary-foreground" 
                  : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-xs font-bold text-sidebar-foreground">
              {empleado?.nombre?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{empleado?.nombre || 'Usuario'}</p>
              <p className="text-xs opacity-50 truncate">{empleado?.rol || 'Rol'}</p>
            </div>
          </div>
          <button 
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </aside>
    </>
  );
}
