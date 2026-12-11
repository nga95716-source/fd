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
    console.error('Forge ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-surface text-dark-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-dark-surface-container border border-dark-outline-variant p-6 flex flex-col gap-4">
            <h1 className="font-headline text-headline-md text-dark-on-surface">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-full bg-lime-accent text-on-lime-accent py-3 px-5 font-label text-label-lg"
            >
              Reload Forge
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
