import React from 'react';
import { RefreshCw } from 'lucide-react';
import './LoadingErrorWrapper.css';

const LoadingErrorWrapper = ({ isLoading, error, onRetry, children }) => {
  if (isLoading) {
    return (
      <div className="loading-wrapper">
        <div className="loading-content">
          <div className="loading-spinner"></div>
          <p className="loading-text">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-wrapper">
        <div className="error-content">
          <h3 className="error-title">Error</h3>
          <p className="error-message">{error}</p>
          {onRetry && (
            <button onClick={onRetry} className="retry-button">
              <RefreshCw />
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  return children;
};

export default LoadingErrorWrapper;