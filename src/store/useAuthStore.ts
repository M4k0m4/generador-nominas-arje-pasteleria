import { create } from 'zustand';
import { Empleado, Tenant, UserRole } from '../types';
import { LocalStorageService } from '../lib/localStorage';

// Hardcoded users for local authentication
interface HardcodedUser {
  username: string;
  password: string;
  role: UserRole;
  nombre: string;
  email: string;
  tenant_id: string;
}

export const DEFAULT_TENANT: Tenant = {
  id: 'tenant_arje',
  name: 'Arjé Pastelería',
  slug: 'arje-pasteleria',
  domain: 'local.arje',
  plan: 'local',
  status: 'active',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
};

const USERS: HardcodedUser[] = [
  {
    username: 'admin',
    password: 'arje2024',
    role: 'owner',
    nombre: 'Daniel Matus',
    email: 'daniel.matus.hdz@gmail.com',
    tenant_id: DEFAULT_TENANT.id
  },
  {
    username: 'usuario',
    password: 'arje2024',
    role: 'admin',
    nombre: 'Biani Sanchez',
    email: 'bianipaolasl@gmail.com',
    tenant_id: DEFAULT_TENANT.id
  }
];

interface Session {
  user: HardcodedUser;
  empleado: Empleado;
  tenant: Tenant;
  timestamp: number;
  expiresAt: number;
}

const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours
const SESSION_KEY = 'arje_session';

interface AuthState {
  user: HardcodedUser | null;
  empleado: Empleado | null;
  tenant: Tenant | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  restoreSession: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  empleado: null,
  tenant: null,
  isAuthenticated: false,

  login: async (username: string, password: string): Promise<boolean> => {
    // Find user in hardcoded list
    const user = USERS.find(
      (u) => u.username === username && u.password === password
    );

    if (!user) {
      return false;
    }

    // Create empleado profile from user
    const empleado: Empleado = {
      id: `emp_${user.username}`,
      tenant_id: user.tenant_id,
      nombre: user.nombre,
      email: user.email,
      rol: user.role,
      tipo_pago: 'hora',
      salario_hora: 0,
      activo: true,
      created_at: new Date()
    };

    // Create session
    const session: Session = {
      user,
      empleado,
      tenant: DEFAULT_TENANT,
      timestamp: Date.now(),
      expiresAt: Date.now() + SESSION_DURATION
    };

    // Save session for the current browser session only
    try {
      LocalStorageService.set(SESSION_KEY, session);
    } catch (error) {
      console.error('Error saving session:', error);
    }

    // Update state
    set({ user, empleado, tenant: DEFAULT_TENANT, isAuthenticated: true });

    return true;
  },

  logout: () => {
    // Clear session from session-scoped storage
    LocalStorageService.remove(SESSION_KEY);

    // Clear state
    set({ user: null, empleado: null, tenant: null, isAuthenticated: false });
  },

  restoreSession: () => {
    try {
      const session = LocalStorageService.get<Session | null>(SESSION_KEY, null);

      if (!session) {
        set({ user: null, empleado: null, tenant: null, isAuthenticated: false });
        return;
      }

      // Check if session is expired
      if (Date.now() > session.expiresAt) {
        console.log('Session expired');
        LocalStorageService.remove(SESSION_KEY);
        set({ user: null, empleado: null, tenant: null, isAuthenticated: false });
        return;
      }

      // Restore session
      set({
        user: session.user,
        empleado: session.empleado,
        tenant: session.tenant || DEFAULT_TENANT,
        isAuthenticated: true
      });

      console.log('Session restored for:', session.user.username);
    } catch (error) {
      console.error('Error restoring session:', error);
      set({ user: null, empleado: null, tenant: null, isAuthenticated: false });
    }
  }
}));
