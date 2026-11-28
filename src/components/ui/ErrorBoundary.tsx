import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { Container } from './Container';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught an error:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let readableMessage = 'The page encountered a problem while loading data.';
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
      if (parsed.error) {
        readableMessage = parsed.error;
      }
    } catch {
      if (this.state.message) {
        readableMessage = this.state.message;
      }
    }

    return (
      <div className="min-h-screen bg-bg py-20">
        <Container width="narrow">
          <div className="rounded-sm border border-border bg-surface p-8 sm:p-10">
            <p className="text-xs font-medium tracking-[0.12em] uppercase text-accent">
              Application Notice
            </p>
            <h1 className="mt-2 font-serif text-2xl font-medium text-ink">
              Unable to display this view
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">{readableMessage}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
              >
                Return to Home
              </Button>
            </div>
          </div>
        </Container>
      </div>
    );
  }
}
