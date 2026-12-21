import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5">
          <div className="cgp-card p-4 mx-auto" style={{ maxWidth: 620 }}>
            <div className="d-flex align-items-center gap-2 text-danger mb-2">
              <AlertCircle size={22} aria-hidden="true" />
              <h1 className="h5 fw-bold mb-0">Something went wrong</h1>
            </div>
            <p className="text-secondary small mb-3">
              The portal encountered a runtime or database permission error. Reloading usually resolves transient
              issues.
            </p>
            <pre
              className="p-3 rounded-3 small mb-3 overflow-auto"
              style={{ backgroundColor: 'var(--cgp-bg)', border: '1px solid var(--cgp-border)', maxHeight: 180 }}
            >
              {this.state.message}
            </pre>
            <button type="button" className="btn-cgp-primary" onClick={this.handleReload}>
              Return to Sign In
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
