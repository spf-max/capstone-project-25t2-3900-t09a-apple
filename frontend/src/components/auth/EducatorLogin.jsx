import React, { useState } from 'react';
import './EducatorLogin.css';
import { useAuth } from '../../contexts/AuthContext';

const EducatorLogin = ({ onLoginSuccess, onSignupClick }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    try {
      const response = await fetch('http://localhost:8000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password
        })
      })
      const data = await response.json();
      if (response.ok) {
        // Save user name to localStorage immediately
        if (data.user && data.user.name) {
          localStorage.setItem('userName', data.user.name);
        }
        await login(data.access_token, formData.email);
        console.log('Login successful:', data)
        onLoginSuccess?.();
      } else {
        const errorMsg = Array.isArray(data.detail) ? data.detail[0].msg : data.detail;
        setErrors({ submit: errorMsg || 'Login Failed'});
      }
    } catch (error) {
      setErrors({ submit: 'Server error. Please try again' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    console.log('Forgot password clicked');
  };

  const isFormValid = formData.email && formData.password;

  return (
    <div className="login-container">
      <div className="login-wrapper">
        <div className="login-left">
          <div className="login-content">
            <h1 className="login-title">Digital Escape Room</h1>
            <p className="login-subtitle">Log in</p>
            
            <div className="login-form-group">
              <label className="login-label">Email address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="login-input"
                placeholder="Enter your email"
              />
              {errors.email && <p className="error-message">{errors.email}</p>}
            </div>

            <div className="login-form-group">
              <label className="login-label">Password</label>
              <div className="login-input-wrapper">
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="login-input"
                  placeholder="••••••••••••"
                />
                <button 
                  type="button"
                  onClick={handleForgotPassword}
                  className="forgot-password"
                >
                  Forgot password?
                </button>
              </div>
              {errors.password && <p className="error-message">{errors.password}</p>}
            </div>

            <div className="remember-section">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="remember-checkbox"
              />
              <label htmlFor="remember" className="remember-label">
                I agree to the terms & policy
              </label>
            </div>

            {errors.submit && (
              <div className="error-message" style={{ marginBottom: '16px', textAlign: 'center' }}>
                {errors.submit}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={!isFormValid || isSubmitting}
              className={`login-button ${isFormValid && !isSubmitting ? 'active' : 'disabled'}`}
            >
              {isSubmitting ? (
                <>
                  <span className="login-spinner"></span>
                  Signing in...
                </>
              ) : (
                'Log in'
              )}
            </button>

            <div className="login-divider">or</div>
            
            <p className="login-footer">
              Don't have an account?{' '}
              <a 
                href="#" 
                onClick={(e) => { 
                  e.preventDefault(); 
                  onSignupClick?.();
                }}
              >
                Sign up
              </a>
            </p>
          </div>
        </div>

        <div className="login-right">
          <img 
            src="https://images.unsplash.com/photo-1545241047-6083a3684587?w=800" 
            alt="Monstera plant"
            className="login-plant-image"
          />
        </div>
      </div>
    </div>
  );
};

export default EducatorLogin;