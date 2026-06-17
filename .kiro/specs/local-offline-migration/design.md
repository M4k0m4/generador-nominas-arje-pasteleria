# Design Document: Local-Offline Migration for ARJÉ-PASTELERÍA

## Overview

This design document outlines the technical approach for migrating the ARJÉ-PASTELERÍA application from a Firebase-based architecture (authentication and Firestore) to a fully local, offline-capable architecture that runs entirely in the browser without external dependencies.

### Goals

- Eliminate all Firebase dependencies (auth, firestore, storage)
- Implement local authentication with hardcoded users
- Replace Firestore with localStorage for data persistence
- Remove unused modules (Quotations and Orders)
- Maintain existing functionality for core modules
- Enable static deployment (open index.html directly)
- Preserve PDF generation capabilities using jsPDF

### Non-Goals

- Cloud synchronization or backup mechanisms
- Multi-device data synchronization
- User registration or password recovery flows
- External API integrations

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph Browser["Browser Environment"]
        subgraph UI["UI Layer"]
            Login[Login Component]
            Dashboard[Dashboard]
            Employees[Employees]
            Attendance[Attendance]
            Payroll[Payroll]
            Reports[Reports]
            Sidebar[Sidebar]
        end
        
        subgraph State["State Management (Zustand)"]
            AuthStore[Auth Store]
            AppStore[App Store]
        end
        
        subgraph Storage["Persistence Layer"]
            LocalStorage[localStorage API]
        end
        
        UI --> State
        State --> Storage
    end
    
    style Browser fill:#f9f9f9
    style UI fill:#e3f2fd
    style State fill:#fff3e0
    style Storage fill:#e8f5e9
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Login
    participant AuthStore
    participant LocalStorage
    
    User->>Login: Enter credentials
    Login->>AuthStore: login(username, password)
    AuthStore->>AuthStore: Validate against USERS array
    
    alt Valid credentials
        AuthStore->>LocalStorage: Save session
        AuthStore->>Login: Return true
        Login->>User: Redirect to Dashboard
    else Invalid credentials
        AuthStore->>Login: Return false
        Login->>User: Show error message
    end
    
    Note over User,LocalStorage: On page reload
    User->>AuthStore: App loads
    AuthStore->>LocalStorage: restoreSession()
    LocalStorage->>AuthStore: Return session data
    AuthStore->>AuthStore: Validate expiration
    
    alt Valid session
        AuthStore->>User: Auto-login to Dashboard
    else Expired/Invalid
        AuthStore->>User: Show Login screen
    end
```

### Data CRUD Flow

```mermaid
sequenceDiagram
    participant Component
    participant AppStore
    participant LocalStorage
    
    Note over Component,LocalStorage: Create Operation
    Component->>AppStore: addEmpleado(data)
    AppStore->>AppStore: Generate unique ID
    AppStore->>AppStore: Add to state array
    AppStore->>LocalStorage: Save updated array
    AppStore->>Component: Trigger re-render
    
    Note over Component,LocalStorage: Read Operation
    Component->>AppStore: Subscribe to empleados
    AppStore->>Component: Return current state
    
    Note over Component,LocalStorage: Update Operation
    Component->>AppStore: updateEmpleado(id, data)
    AppStore->>AppStore: Find and update in array
    AppStore->>LocalStorage: Save updated array
    AppStore->>Component: Trigger re-render
    
    Note over Component,LocalStorage: Delete Operation
    Component->>AppStore: deleteEmpleado(id)
    AppStore->>AppStore: Remove from array
    AppStore->>LocalStorage: Save updated array
    AppStore->>Component: Trigger re-render
```

### Architecture Changes

**Before (Firebase-based):**
```
Components → Zustand Stores → Firebase SDK → Cloud Services
                                    ↓
                            (auth, firestore, storage)
```

**After (Local-only):**
```
Components → Zustand Stores → localStorage API
                    ↓
            (local validation & persistence)
```

### Key Architectural Decisions

1. **State Management**: Continue using Zustand for reactive state management
2. **Data Persistence**: Replace Firestore with localStorage (JSON serialization)
3. **Authentication**: Replace Firebase Auth with local credential validation
4. **Session Management**: Store session state in localStorage with expiration
5. **PDF Generation**: Use jsPDF (already implemented) for client-side PDF creation
6. **Build Configuration**: Configure Vite with `base: './'` for relative paths

## Components and Interfaces

### 1. Authentication Store (useAuthStore.ts)

**Purpose**: Manage authentication state and session persistence

**Interface**:
```typescript
interface HardcodedUser {
  username: string;
  password: string;
  role: 'admin' | 'usuario';
  nombre: string;
  email: string;
}

interface AuthState {
  user: HardcodedUser | null;
  empleado: Empleado | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  restoreSession: () => void;
}
```

**Hardcoded Users**:
```typescript
const USERS: HardcodedUser[] = [
  {
    username: 'admin',
    password: 'arje2024',
    role: 'admin',
    nombre: 'Daniel Matus',
    email: 'daniel.matus@arje.com'
  },
  {
    username: 'usuario',
    password: 'arje2024',
    role: 'admin',
    nombre: 'Biani Sanchez',
    email: 'biani.sanchez@arje.com'
  }
];
```

**Key Methods**:
- `login(username, password)`: Validates credentials against hardcoded users
- `logout()`: Clears session from localStorage
- `restoreSession()`: Restores session on app load if valid

### 2. Application Store (useAppStore.ts)

**Purpose**: Manage application state and data persistence

**Interface**:
```typescript
type Module = 'dashboard' | 'empleados' | 'asistencia' | 'nomina' | 'reportes';

interface AppState {
  currentModule: Module;
  setCurrentModule: (module: Module) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  
  // Data management
  empleados: Empleado[];
  asistencias: Asistencia[];
  nominas: Nomina[];
  
  // CRUD operations
  addEmpleado: (empleado: Omit<Empleado, 'id'>) => void;
  updateEmpleado: (id: string, data: Partial<Empleado>) => void;
  deleteEmpleado: (id: string) => void;
  
  addAsistencia: (asistencia: Omit<Asistencia, 'id'>) => void;
  updateAsistencia: (id: string, data: Partial<Asistencia>) => void;
  deleteAsistencia: (id: string) => void;
  
  // Persistence
  loadFromStorage: () => void;
  saveToStorage: () => void;
}
```

**Storage Keys**:
- `arje_empleados`: Array of employee records
- `arje_asistencias`: Array of attendance records
- `arje_nominas`: Array of payroll records
- `arje_session`: Current user session data

**Storage Structure Example**:
```typescript
// localStorage structure
{
  "arje_session": {
    "user": {
      "username": "admin",
      "role": "admin",
      "nombre": "Daniel Matus",
      "email": "daniel.matus@arje.com"
    },
    "timestamp": 1704067200000,
    "expiresAt": 1704153600000
  },
  "arje_empleados": [
    {
      "id": "emp_1704067200000_abc123",
      "nombre": "Juan Pérez",
      "email": "juan@example.com",
      "rol": "usuario",
      "salario_hora": 50,
      "dia_pago": "sabado",
      "activo": true,
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "arje_asistencias": [...],
  "arje_nominas": [...]
}
```

**ID Generation Strategy**:
```typescript
// Generate unique IDs for new records
const generateId = (prefix: string) => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Example usage
const newEmpleadoId = generateId('emp'); // "emp_1704067200000_abc123"
const newAsistenciaId = generateId('ast'); // "ast_1704067200000_xyz789"
```

### 3. Local Storage Service

**Purpose**: Centralized localStorage operations with error handling

**Interface**:
```typescript
class LocalStorageService {
  static get<T>(key: string, defaultValue: T): T;
  static set<T>(key: string, value: T): void;
  static remove(key: string): void;
  static clear(): void;
  static has(key: string): boolean;
}
```

**Implementation Details**:
- JSON serialization/deserialization
- Error handling for quota exceeded
- Type-safe operations with generics
- Automatic fallback to default values

### 4. Login Component

**Changes**:
- Remove Firebase imports
- Remove Google Sign-In button
- Remove registration functionality
- Simplify to username/password form
- Connect to local AuthStore

**New Interface**:
```typescript
interface LoginProps {}

interface LoginState {
  username: string;
  password: string;
  loading: boolean;
  error: string | null;
}
```

### 5. Data Components (Employees, Attendance, Payroll, Reports)

**Changes for Each Component**:
- Remove all Firebase imports (`firebase/firestore`)
- Remove `onSnapshot` listeners
- Replace with Zustand store subscriptions
- Replace Firestore operations with store methods
- Remove `serverTimestamp()` usage (use `new Date()`)

**Pattern**:
```typescript
// Before (Firebase)
const unsubscribe = onSnapshot(collection(db, 'empleados'), (snapshot) => {
  const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  setEmpleados(data);
});

// After (Local)
const { empleados } = useAppStore();
// Zustand automatically re-renders on state changes
```

### 6. Sidebar Component

**Changes**:
- Remove navigation items for 'pedidos' and 'cotizaciones'
- Update Module type to exclude removed modules
- Maintain existing navigation logic

**Updated Navigation Items**:
```typescript
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'empleados', label: 'Empleados', icon: Users },
  { id: 'asistencia', label: 'Asistencia', icon: Calendar },
  { id: 'nomina', label: 'Nómina', icon: DollarSign },
  { id: 'reportes', label: 'Reportes', icon: FileText },
];
```

### 7. Module Removal (Orders and Quotations)

**Rationale**: The user has confirmed that Orders and Quotations modules are no longer used, as they are managed through an external document.

**Files to Remove**:
- `src/components/Orders.tsx`
- `src/components/Quotations.tsx`

**Files to Update**:
- `src/App.tsx`: Remove imports and switch cases for 'pedidos' and 'cotizaciones'
- `src/store/useAppStore.ts`: Update Module type definition
- `src/components/Sidebar.tsx`: Remove navigation items

**App.tsx Changes**:
```typescript
// Remove these imports
// import { Orders } from './components/Orders';
// import { Quotations } from './components/Quotations';

// Update renderModule function
const renderModule = () => {
  switch (currentModule) {
    case 'dashboard': return <Dashboard />;
    case 'empleados': return <Employees />;
    case 'asistencia': return <Attendance />;
    case 'nomina': return <Payroll />;
    case 'reportes': return <Reports />;
    default: return <Dashboard />;
  }
};
```

**useAppStore.ts Changes**:
```typescript
// Update Module type
type Module = 'dashboard' | 'empleados' | 'asistencia' | 'nomina' | 'reportes';
```

## Data Models

### Empleado (Employee)

```typescript
interface Empleado {
  id: string;
  nombre: string;
  email: string;
  rol: 'admin' | 'usuario';
  salario_hora: number;
  dia_pago: 'viernes' | 'sabado' | 'lunes';
  puesto?: string;
  codigo_empleado?: string;
  activo: boolean;
  created_at: Date;
}
```

### Asistencia (Attendance)

```typescript
interface Asistencia {
  id: string;
  empleado_id: string;
  fecha: Date;
  hora_entrada: string;
  hora_salida?: string;
  horas_trabajadas?: number;
  notas?: string;
  created_at: Date;
}
```

### Nomina (Payroll)

```typescript
interface Nomina {
  id: string;
  empleado_id: string;
  periodo_inicio: Date;
  periodo_fin: Date;
  horas_trabajadas: number;
  salario_hora: number;
  total: number;
  pagado: boolean;
  fecha_pago?: Date;
  created_at: Date;
}
```

### Session

```typescript
interface Session {
  user: HardcodedUser;
  empleado: Empleado;
  timestamp: number;
  expiresAt: number;
}
```

## Error Handling

### Authentication Errors

```typescript
enum AuthError {
  INVALID_CREDENTIALS = 'Credenciales inválidas',
  SESSION_EXPIRED = 'Sesión expirada',
  NO_SESSION = 'No hay sesión activa',
}
```

**Handling Strategy**:
- Display user-friendly error messages using toast notifications
- Redirect to login on session expiration
- Clear invalid session data automatically

### Storage Errors

```typescript
enum StorageError {
  QUOTA_EXCEEDED = 'Espacio de almacenamiento lleno',
  PARSE_ERROR = 'Error al leer datos guardados',
  WRITE_ERROR = 'Error al guardar datos',
}
```

**Handling Strategy**:
- Catch and log localStorage quota errors
- Provide fallback to in-memory storage if localStorage fails
- Show warning to user when storage is nearly full
- Implement data cleanup for old records

### Data Validation Errors

```typescript
interface ValidationError {
  field: string;
  message: string;
}
```

**Handling Strategy**:
- Validate all inputs before saving
- Show field-specific error messages
- Prevent invalid data from being persisted
- Use Zod or similar for schema validation

## Testing Strategy

### Unit Tests

**Focus Areas**:
- LocalStorageService methods (get, set, remove, clear)
- AuthStore login/logout logic
- AppStore CRUD operations
- Data serialization/deserialization
- Session validation and expiration

**Example Tests**:
```typescript
describe('LocalStorageService', () => {
  it('should store and retrieve data correctly', () => {
    const data = { name: 'Test' };
    LocalStorageService.set('test', data);
    expect(LocalStorageService.get('test', {})).toEqual(data);
  });
  
  it('should return default value when key does not exist', () => {
    expect(LocalStorageService.get('nonexistent', 'default')).toBe('default');
  });
});

describe('AuthStore', () => {
  it('should authenticate valid credentials', async () => {
    const result = await authStore.login('admin', 'arje2024');
    expect(result).toBe(true);
    expect(authStore.isAuthenticated).toBe(true);
  });
  
  it('should reject invalid credentials', async () => {
    const result = await authStore.login('admin', 'wrong');
    expect(result).toBe(false);
    expect(authStore.isAuthenticated).toBe(false);
  });
});
```

### Integration Tests

**Focus Areas**:
- Complete login flow
- Data persistence across page reloads
- CRUD operations for each entity type
- Session restoration on app load
- PDF generation functionality

**Example Tests**:
```typescript
describe('Employee Management', () => {
  it('should persist employee data across reloads', () => {
    // Add employee
    appStore.addEmpleado({ nombre: 'Test', email: 'test@test.com', ... });
    
    // Simulate page reload
    const newStore = createAppStore();
    newStore.loadFromStorage();
    
    expect(newStore.empleados).toHaveLength(1);
    expect(newStore.empleados[0].nombre).toBe('Test');
  });
});
```

### Manual Testing Checklist

- [ ] Login with both hardcoded users
- [ ] Logout and verify session cleared
- [ ] Create, edit, delete employees
- [ ] Record attendance entries
- [ ] Generate payroll records
- [ ] View reports and dashboards
- [ ] Generate PDF documents
- [ ] Reload page and verify data persists
- [ ] Open app from file:// protocol
- [ ] Verify no network requests in DevTools
- [ ] Test with localStorage disabled (fallback)
- [ ] Test with full localStorage (quota error)

### Browser Compatibility Testing

**Target Browsers**:
- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)

**Test Cases**:
- localStorage availability
- JSON serialization limits
- Date handling across browsers
- PDF generation compatibility

## Implementation Plan

### Phase 1: Core Infrastructure (Priority: High)

1. Create LocalStorageService utility
2. Update AuthStore with hardcoded users
3. Implement local authentication logic
4. Add session persistence and restoration
5. Update Login component

**Estimated Effort**: 4-6 hours

### Phase 2: Data Layer Migration (Priority: High)

1. Update AppStore with localStorage integration
2. Implement CRUD operations for all entities
3. Add data serialization/deserialization
4. Implement automatic persistence on state changes

**Estimated Effort**: 6-8 hours

### Phase 3: Component Updates (Priority: High)

1. Update Employees component
2. Update Attendance component
3. Update Payroll component
4. Update Reports component
5. Update Dashboard component
6. Update Sidebar (remove unused modules)

**Estimated Effort**: 8-10 hours

### Phase 4: Cleanup and Configuration (Priority: Medium)

1. Remove Firebase files and dependencies
2. Update vite.config.ts for static mode
3. Remove unused components (Orders, Quotations)
4. Clean up imports and dead code
5. Update package.json

**Estimated Effort**: 2-3 hours

### Phase 5: Testing and Validation (Priority: High)

1. Write unit tests
2. Write integration tests
3. Perform manual testing
4. Test static deployment
5. Verify zero external dependencies

**Estimated Effort**: 4-6 hours

**Total Estimated Effort**: 24-33 hours

## Deployment and Build Configuration

### Vite Configuration

**File**: `vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  base: './', // Critical for static mode
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: undefined, // Single bundle for simplicity
      },
    },
  },
});
```

### Package.json Updates

**Dependencies to Remove**:
```json
{
  "firebase": "^12.12.0",
  "@google/genai": "^1.29.0"
}
```

**Dependencies to Keep**:
- `jspdf`: For PDF generation
- `html2canvas`: For PDF content capture
- `zustand`: For state management
- `react`, `react-dom`: Core framework
- All UI dependencies (shadcn components, lucide-react, etc.)

### Build Process

```bash
# Clean previous build
npm run clean

# Build for production
npm run build

# Output: dist/ folder with index.html and assets
```

**Build Verification**:
```bash
# Check bundle size
ls -lh dist/assets/

# Verify no Firebase in bundle
grep -r "firebase" dist/assets/ || echo "✓ No Firebase found"

# Test static deployment
open dist/index.html
```

### Static Deployment

**Usage**:
1. Run `npm run build`
2. Copy `dist/` folder to target location
3. Open `dist/index.html` in browser
4. Application runs without web server

**Considerations**:
- All assets use relative paths
- No server-side routing needed
- Works from `file://` protocol
- localStorage persists per origin

## Security Considerations

### Authentication Security

**Limitations**:
- Hardcoded credentials in source code (visible in bundle)
- No password hashing (credentials in plain text)
- No brute-force protection
- No session timeout enforcement

**Mitigations**:
- Document that this is for local/trusted use only
- Implement session expiration (e.g., 24 hours)
- Add logout on browser close option
- Consider obfuscation for production build

### Data Security

**Risks**:
- localStorage data is unencrypted
- Data visible in browser DevTools
- No access control beyond authentication
- Data persists until manually cleared

**Mitigations**:
- Document data privacy limitations
- Implement data export/backup functionality
- Add manual data clear option
- Consider encryption for sensitive fields

### XSS Protection

**Measures**:
- React's built-in XSS protection
- Sanitize user inputs
- Use dangerouslySetInnerHTML sparingly
- Validate all data before rendering

## Performance Considerations

### localStorage Limits

**Browser Limits**:
- Chrome/Edge: ~10MB per origin
- Firefox: ~10MB per origin
- Safari: ~5MB per origin

**Monitoring Strategy**:
```typescript
// Check localStorage usage
const getStorageSize = (): number => {
  let total = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length;
    }
  }
  return total;
};

// Warn user when approaching limit
const checkStorageQuota = () => {
  const size = getStorageSize();
  const limitMB = 5; // Conservative estimate
  const usagePercent = (size / (limitMB * 1024 * 1024)) * 100;
  
  if (usagePercent > 80) {
    console.warn(`localStorage usage: ${usagePercent.toFixed(1)}%`);
    // Show warning to user
  }
};
```

**Data Management**:
- Implement data archiving for old records
- Provide data export functionality
- Add manual cleanup options
- Consider pagination for large datasets

### Optimization Strategies

**1. Lazy Loading**:
```typescript
// Load only current module's data
const loadModuleData = (module: Module) => {
  switch (module) {
    case 'empleados':
      return LocalStorageService.get('arje_empleados', []);
    case 'asistencia':
      return LocalStorageService.get('arje_asistencias', []);
    // ... other modules
  }
};
```

**2. Debounced Saves**:
```typescript
// Avoid excessive localStorage writes
import { debounce } from 'lodash';

const debouncedSave = debounce((key: string, data: any) => {
  LocalStorageService.set(key, data);
}, 500);
```

**3. Data Compression** (Optional):
```typescript
// For large datasets, consider compression
import pako from 'pako';

const compressData = (data: any): string => {
  const json = JSON.stringify(data);
  const compressed = pako.deflate(json);
  return btoa(String.fromCharCode(...compressed));
};

const decompressData = (compressed: string): any => {
  const binary = atob(compressed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const decompressed = pako.inflate(bytes, { to: 'string' });
  return JSON.parse(decompressed);
};
```

### Rendering Performance

**Optimization Techniques**:
- Use React.memo for expensive components
- Implement virtual scrolling for large lists
- Debounce search/filter operations
- Lazy load heavy components (Reports, Dashboard charts)

## Migration Checklist

### Pre-Migration

- [ ] Backup current Firebase data
- [ ] Export existing data to JSON
- [ ] Document current user accounts
- [ ] Test current functionality
- [ ] Create migration branch in Git

**Data Export Script**:
```typescript
// Run this in browser console while connected to Firebase
const exportFirebaseData = async () => {
  const collections = ['empleados', 'asistencias', 'nominas'];
  const exportData: any = {};
  
  for (const collectionName of collections) {
    const snapshot = await getDocs(collection(db, collectionName));
    exportData[collectionName] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }
  
  // Download as JSON
  const blob = new Blob([JSON.stringify(exportData, null, 2)], {
    type: 'application/json'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `arje-backup-${Date.now()}.json`;
  a.click();
};

exportFirebaseData();
```

### During Migration

- [ ] Create feature branch
- [ ] Implement LocalStorageService
- [ ] Update AuthStore
- [ ] Update AppStore
- [ ] Update all components
- [ ] Remove Firebase dependencies
- [ ] Update build configuration
- [ ] Run tests
- [ ] Test in multiple browsers

### Post-Migration

- [ ] Verify all features work
- [ ] Test static deployment
- [ ] Verify zero network requests
- [ ] Import backed-up data
- [ ] Update documentation
- [ ] Deploy to production
- [ ] Archive Firebase project

**Data Import Script**:
```typescript
// Import backed-up data into localStorage
const importBackupData = (backupData: any) => {
  try {
    // Import empleados
    if (backupData.empleados) {
      LocalStorageService.set('arje_empleados', backupData.empleados);
      console.log(`✓ Imported ${backupData.empleados.length} employees`);
    }
    
    // Import asistencias
    if (backupData.asistencias) {
      LocalStorageService.set('arje_asistencias', backupData.asistencias);
      console.log(`✓ Imported ${backupData.asistencias.length} attendance records`);
    }
    
    // Import nominas
    if (backupData.nominas) {
      LocalStorageService.set('arje_nominas', backupData.nominas);
      console.log(`✓ Imported ${backupData.nominas.length} payroll records`);
    }
    
    console.log('✓ Data import completed successfully');
    window.location.reload();
  } catch (error) {
    console.error('✗ Data import failed:', error);
  }
};

// Usage: Paste backup JSON and run
// importBackupData(YOUR_BACKUP_DATA_HERE);
```

## Rollback Plan

If migration fails or issues arise:

1. **Immediate Rollback**: Revert to previous Git commit
2. **Data Recovery**: Restore from Firebase backup
3. **Gradual Migration**: Implement feature flags to toggle between Firebase and local storage
4. **Hybrid Approach**: Keep Firebase as backup while testing local storage

## Troubleshooting Guide

### Common Issues and Solutions

**Issue 1: "localStorage is not defined"**
```typescript
// Solution: Check for localStorage availability
const isLocalStorageAvailable = (): boolean => {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
};

// Fallback to in-memory storage
let memoryStorage: Record<string, string> = {};

const storage = {
  getItem: (key: string) => {
    return isLocalStorageAvailable() 
      ? localStorage.getItem(key)
      : memoryStorage[key] || null;
  },
  setItem: (key: string, value: string) => {
    if (isLocalStorageAvailable()) {
      localStorage.setItem(key, value);
    } else {
      memoryStorage[key] = value;
    }
  },
  // ... other methods
};
```

**Issue 2: "QuotaExceededError"**
```typescript
// Solution: Implement data cleanup
const cleanupOldData = () => {
  const asistencias = LocalStorageService.get('arje_asistencias', []);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  
  // Keep only last 6 months of attendance
  const filtered = asistencias.filter((a: Asistencia) => 
    new Date(a.fecha) > sixMonthsAgo
  );
  
  LocalStorageService.set('arje_asistencias', filtered);
  console.log(`Cleaned up ${asistencias.length - filtered.length} old records`);
};
```

**Issue 3: "Data not persisting"**
```typescript
// Solution: Verify save is being called
const debugStorage = () => {
  console.log('Current localStorage keys:', Object.keys(localStorage));
  console.log('Empleados:', LocalStorageService.get('arje_empleados', []));
  console.log('Storage size:', getStorageSize(), 'bytes');
};
```

**Issue 4: "Session expires immediately"**
```typescript
// Solution: Check session expiration logic
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

const createSession = (user: HardcodedUser): Session => {
  return {
    user,
    timestamp: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION
  };
};

const isSessionValid = (session: Session | null): boolean => {
  if (!session) return false;
  return Date.now() < session.expiresAt;
};
```

**Issue 5: "App doesn't work from file://"**
```typescript
// Solution: Verify Vite config has base: './'
// vite.config.ts
export default defineConfig({
  base: './', // Must be relative
  // ...
});

// Also check that no absolute paths are used in code
// Bad: <img src="/logo.png" />
// Good: <img src="./logo.png" />
```

**Issue 6: "Date serialization issues"**
```typescript
// Solution: Use ISO strings for dates
const serializeDate = (date: Date): string => {
  return date.toISOString();
};

const deserializeDate = (dateString: string): Date => {
  return new Date(dateString);
};

// In LocalStorageService
const set = <T>(key: string, value: T): void => {
  const serialized = JSON.stringify(value, (key, val) => {
    if (val instanceof Date) {
      return { __type: 'Date', value: val.toISOString() };
    }
    return val;
  });
  localStorage.setItem(key, serialized);
};

const get = <T>(key: string, defaultValue: T): T => {
  const item = localStorage.getItem(key);
  if (!item) return defaultValue;
  
  return JSON.parse(item, (key, val) => {
    if (val && val.__type === 'Date') {
      return new Date(val.value);
    }
    return val;
  });
};
```

## Future Enhancements

### Potential Improvements

1. **Data Export/Import**: Allow users to backup and restore data
2. **Encryption**: Encrypt sensitive data in localStorage
3. **Data Compression**: Compress large datasets to save space
4. **IndexedDB Migration**: Use IndexedDB for larger storage capacity
5. **PWA Features**: Add service worker for true offline capability
6. **Multi-User Support**: Allow multiple user profiles on same device
7. **Data Sync**: Optional cloud sync for backup purposes

### Not Planned (Out of Scope)

- Cloud synchronization
- Multi-device support
- User registration
- Password recovery
- External API integrations
- Real-time collaboration

## Conclusion

This design provides a comprehensive approach to migrating ARJÉ-PASTELERÍA from Firebase to a fully local, offline-capable architecture. The migration maintains all existing functionality while eliminating external dependencies, enabling the application to run as a standalone static website that can be opened directly from the file system.

The key technical decisions—using Zustand for state management, localStorage for persistence, and hardcoded users for authentication—provide a simple yet effective solution for a local-only application. The phased implementation plan ensures a systematic migration with clear testing and validation at each stage.
