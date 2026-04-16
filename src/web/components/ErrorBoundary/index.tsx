import { Component, ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (this.props.onError) {
      this.props.onError(error, info);
      return;
    }

    console.error("Unhandled error boundary exception", error, info);
  }

  render() {
    const { hasError } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      if (fallback) {
        return <>{fallback}</>;
      }

      return (
        <div className="min-h-screen bg-grey-6 flex items-center justify-center px-6">
          <div
            className="w-full max-w-md rounded-2xl bg-grey-10 p-6 text-center"
            role="alert"
          >
            <h1 className="text-xl font-semibold text-text-heading">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-text-body">
              Please refresh the page and try again.
            </p>
            <button
              type="button"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-grey-6 hover:bg-grey-100 transition-colors"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }

    return <>{children}</>;
  }
}

export default ErrorBoundary;
