import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppRoutes } from './routes';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-full flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
        <p className="mt-1 text-sm text-slate-500">Please reload the page. If it keeps happening, sign out and sign in again.</p>
        <button onClick={() => window.location.reload()} className="mt-5 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Reload</button>
      </div>
    );
  }
}

export default function App() {
  return <ErrorBoundary><AppRoutes /></ErrorBoundary>;
}
