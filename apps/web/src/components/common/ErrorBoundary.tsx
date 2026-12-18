// Catches a crash while a page renders and shows a way back instead of a blank screen.
// Pass `resetKey` (the current path) so moving to another page clears the error.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  resetKey?: string;
  /** Where "Go back" leads: the storefront home or the admin dashboard. */
  homeHref?: string;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed:', error, info.componentStack);
  }

  override componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override render() {
    if (!this.state.error) return this.props.children;
    const home = this.props.homeHref ?? '/';
    return (
      <div role="alert" className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 text-center">
        <p className="eyebrow mb-4">Something went wrong</p>
        <h1 className="font-serif text-3xl md:text-4xl text-obsidian-50 mb-4">This page didn't load properly</h1>
        <p className="text-obsidian-400 mb-8 max-w-md leading-relaxed">
          Please reload the page. If it keeps happening, try again in a few minutes.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button type="button" className="btn-liquid-gold" onClick={() => window.location.reload()}>
            <RotateCcw size={16} aria-hidden="true" />
            Reload page
          </button>
          {/* a plain link: a full page load also clears whatever state broke */}
          <a href={home} className="btn-glass">
            {home === '/' ? 'Go to home page' : 'Go to dashboard'}
          </a>
        </div>
      </div>
    );
  }
}
