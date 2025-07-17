import { useState } from 'react';
import './ResetPassword.css';

const ResetPassword = ({ token, onBackToLogin }) => {
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await fetch('http://localhost:8000/api/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: token,
          new_password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        setIsSubmitted(true);
      } else {
        setErrors({ submit: data.detail || 'Failed to reset password' });
      }
    } catch (error) {
      setErrors({ submit: 'Server error. Please try again later.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="reset-password-container">
        <div className="reset-password-wrapper">
          <div className="reset-password-left">
            <div className="reset-password-content">
              <h1 className="reset-password-title">Password Reset Successful</h1>
              <p className="reset-password-subtitle">
                Your password has been successfully reset.
              </p>
              
              <div className="reset-password-success-icon">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" stroke="#4CAF50" strokeWidth="2"/>
                  <path d="M8 12l2 2 4-4" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>

              <p className="reset-password-info">
                You can now log in with your new password.
              </p>

              <button
                onClick={onBackToLogin}
                className="reset-password-button active"
              >
                Back to Login
              </button>
            </div>
          </div>

          <div className="reset-password-right">
            <img 
              src="https://images.unsplash.com/photo-1545241047-6083a3684587?w=800" 
              alt="Monstera plant"
              className="reset-password-plant-image"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="reset-password-container">
      <div className="reset-password-wrapper">
        <div className="reset-password-left">
          <div className="reset-password-content">
            <h1 className="reset-password-title">Set New Password</h1>
            <p className="reset-password-subtitle">
              Your new password must be different from previous used passwords.
            </p>
            
            <div className="reset-password-form-group">
              <label className="reset-password-label">New Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="reset-password-input"
                placeholder="Enter new password"
              />
              {errors.password && <p className="error-message">{errors.password}</p>}
            </div>

            <div className="reset-password-form-group">
              <label className="reset-password-label">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className="reset-password-input"
                placeholder="Confirm new password"
              />
              {errors.confirmPassword && <p className="error-message">{errors.confirmPassword}</p>}
            </div>

            {errors.submit && (
              <div className="error-message" style={{ marginBottom: '16px', textAlign: 'center' }}>
                {errors.submit}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={!formData.password || !formData.confirmPassword || isSubmitting}
              className={`reset-password-button ${formData.password && formData.confirmPassword && !isSubmitting ? 'active' : 'disabled'}`}
            >
              {isSubmitting ? (
                <>
                  <span className="reset-password-spinner"></span>
                  Resetting...
                </>
              ) : (
                'Reset Password'
              )}
            </button>

            <button
              onClick={onBackToLogin}
              className="reset-password-back"
            >
              ← Back to Login
            </button>
          </div>
        </div>

        <div className="reset-password-right">
          <img 
            src="https://images.unsplash.com/photo-1545241047-6083a3684587?w=800" 
            alt="Monstera plant"
            className="reset-password-plant-image"
          />
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;