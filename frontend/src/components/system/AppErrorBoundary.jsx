import React from 'react';

// This component serves as a global error boundary for the application.
export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error, errorInfo) {
    // Keep console logging for now; this can be replaced with Sentry/LogRocket later.
    console.error('AppErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-neutral-bg flex items-center justify-center px-4">
          <div className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-6 sm:p-8 shadow-sm text-center">
            <p className="inline-flex items-center rounded-full bg-red-100 text-red-700 text-xs font-semibold px-3 py-1 mb-4">
              System Error
            </p>
            <h1 className="text-2xl font-display font-bold text-text-primary mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-text-secondary mb-6">
              We hit an unexpected issue. Please refresh the page. If this continues, contact support with the error below.
            </p>
            <div className="bg-neutral-bg border border-neutral-border rounded-lg px-3 py-2 text-left text-xs text-text-secondary break-all mb-6">
              {this.state.message}
            </div>
            <button type="button" onClick={this.handleReload} className="btn btn-primary">
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

