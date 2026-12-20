import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected rendering issue occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F0E6] text-[#171A17] flex items-center justify-center p-8">
          <div className="max-w-lg border border-[#102B20]/15 bg-white p-10">
            <p className="text-xs tracking-[0.2em] uppercase text-[#72523B] mb-3">Notice</p>
            <h1 className="font-serif text-3xl text-[#102B20] mb-4">Something interrupted this view.</h1>
            <p className="text-sm text-[#171A17]/80 leading-relaxed mb-6">
              Please reload the page to return to Flame Tree Stables.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#102B20] text-[#F5F0E6] text-xs tracking-[0.14em] uppercase hover:bg-[#091B15] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
