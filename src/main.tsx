import {StrictMode, Component, ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import dayjs from 'dayjs';
import 'dayjs/locale/es';
import './index.css';

dayjs.locale('es');

interface ErrorBoundaryState { error: Error | null; }
class ErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  constructor(props: {children: ReactNode}) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error, info: {componentStack: string}) {
    console.error('=== APP CRASH ===', error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: '2rem', fontFamily: 'monospace', background: '#1a1a1a',
          color: '#ff6b6b', minHeight: '100vh', boxSizing: 'border-box'
        }}>
          <h1 style={{color: '#ff6b6b', marginBottom: '1rem'}}>⚠️ Error al cargar la aplicación</h1>
          <p style={{color: '#ffd6d6', marginBottom: '1rem', fontSize: '1.1rem'}}>
            {this.state.error.message}
          </p>
          <pre style={{
            background: '#2d2d2d', padding: '1rem', borderRadius: '8px',
            overflow: 'auto', color: '#ffaa80', fontSize: '0.85rem'
          }}>
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: '1.5rem', padding: '0.75rem 1.5rem',
              background: '#4A3B8C', color: 'white', border: 'none',
              borderRadius: '8px', cursor: 'pointer', fontSize: '1rem'
            }}
          >
            🔄 Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
