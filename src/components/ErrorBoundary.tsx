import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('MAISONÉ UI ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something interrupted your session. Please reload to continue browsing MAISONÉ.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          friendlyMessage = `Access notice: ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendlyMessage = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#F7F4EF] text-[#181715] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-[#E5DFD5] bg-white p-8 text-center">
            <p className="text-xs tracking-widest uppercase text-[#9A744B] mb-3">MAISONÉ Atelier</p>
            <h1 className="font-editorial text-3xl mb-3">Unable to display view</h1>
            <p className="text-sm text-[#57534E] mb-6 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-6 py-3 bg-[#181715] text-[#F7F4EF] text-xs tracking-wider uppercase hover:bg-[#9A744B] transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
