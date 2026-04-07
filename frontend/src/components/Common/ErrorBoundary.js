import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { 
            hasError: false, 
            error: null, 
            errorInfo: null 
        };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
        this.setState({ errorInfo });
        
        // You can also log to an error reporting service here
        // logErrorToService(error, errorInfo);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
        if (this.props.onReset) {
            this.props.onReset();
        }
    };

    render() {
        const { hasError, error, errorInfo } = this.state;
        const { fallback, children } = this.props;

        if (hasError) {
            if (fallback) {
                return fallback;
            }

            // Default error UI
            return (
                <div style={{
                    padding: '40px',
                    textAlign: 'center',
                    fontFamily: 'Arial, sans-serif',
                    background: '#fef2f2',
                    borderRadius: '12px',
                    margin: '20px',
                    border: '1px solid #fecaca'
                }}>
                    <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
                    <h2 style={{ color: '#dc2626', marginBottom: '10px' }}>
                        Something went wrong
                    </h2>
                    <p style={{ color: '#64748b', marginBottom: '20px' }}>
                        An error occurred in this section. Please try refreshing the page.
                    </p>
                    {this.props.showDetails && process.env.NODE_ENV === 'development' && (
                        <details style={{ textAlign: 'left', marginTop: '20px', padding: '10px', background: '#f8fafc', borderRadius: '8px' }}>
                            <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>Error Details</summary>
                            <pre style={{ marginTop: '10px', fontSize: '12px', overflow: 'auto' }}>
                                {error && error.toString()}
                                <br />
                                {errorInfo && errorInfo.componentStack}
                            </pre>
                        </details>
                    )}
                    <button
                        onClick={this.handleReset}
                        style={{
                            marginTop: '20px',
                            padding: '10px 24px',
                            background: '#0ea5e9',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '14px'
                        }}
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        return children;
    }
}

// Higher-order component to wrap components with ErrorBoundary
export const withErrorBoundary = (WrappedComponent, fallback = null) => {
    return function WithErrorBoundaryWrapper(props) {
        return (
            <ErrorBoundary fallback={fallback}>
                <WrappedComponent {...props} />
            </ErrorBoundary>
        );
    };
};

export default ErrorBoundary;