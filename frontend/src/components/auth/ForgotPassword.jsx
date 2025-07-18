import { useState } from 'react';
import './ForgotPassword.css';

const ForgotPassword = ({ onBackToLogin }) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async () => {
    if (!email) {
      setError('Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setError('Invalid email format');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8000/api/request-password-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (response.ok) {
        setIsSubmitted(true);
      } else {
        setError(data.detail || 'Failed to send reset email');
      }
    } catch (error) {
      setError('Server error. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="forgot-password-container">
        <div className="forgot-password-wrapper">
          <div className="forgot-password-left">
            <div className="forgot-password-content">
              <h1 className="forgot-password-title">Check your email</h1>
              <p className="forgot-password-subtitle">
                We've sent a password reset link to <strong>{email}</strong>
              </p>
              
              <div className="forgot-password-success-icon">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" stroke="#4CAF50" strokeWidth="2"/>
                  <path d="M8 12l2 2 4-4" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>

              <p className="forgot-password-info">
                Please check your email inbox and follow the instructions to reset your password.
              </p>

              <button
                onClick={onBackToLogin}
                className="forgot-password-button active"
              >
                Back to Login
              </button>
            </div>
          </div>

          <div className="forgot-password-right">
            <img 
              src="https://images.unsplash.com/photo-1545241047-6083a3684587?w=800" 
              alt="Monstera plant"
              className="forgot-password-plant-image"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-wrapper">
        <div className="forgot-password-left">
          <div className="forgot-password-content">
            <h1 className="forgot-password-title">Forgot Password?</h1>
            <p className="forgot-password-subtitle">
              No worries, we'll send you reset instructions.
            </p>
            
            <div className="forgot-password-form-group">
              <label className="forgot-password-label">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                className="forgot-password-input"
                placeholder="Enter your email"
              />
              {error && <p className="error-message">{error}</p>}
            </div>

            <button
              onClick={handleSubmit}
              disabled={!email || isSubmitting}
              className={`forgot-password-button ${email && !isSubmitting ? 'active' : 'disabled'}`}
            >
              {isSubmitting ? (
                <>
                  <span className="forgot-password-spinner"></span>
                  Sending...
                </>
              ) : (
                'Reset Password'
              )}
            </button>

            <button
              onClick={onBackToLogin}
              className="forgot-password-back"
            >
              ← Back to Login
            </button>
          </div>
        </div>

        <div className="forgot-password-right">
          <img 
            src="https://images.unsplash.com/photo-1545241047-6083a3684587?w=800" 
            alt="Monstera plant"
            className="forgot-password-plant-image"
          />
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;