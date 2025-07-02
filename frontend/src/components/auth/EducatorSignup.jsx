import React, { useState } from 'react';
import './EducatorSignup.css';
import { useAuth } from '../../contexts/AuthContext';

const EducatorSignup = ({ onSignupSuccess, onLoginClick }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name) {
      newErrors.name = 'Name is required';
    }
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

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

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('http://localhost:8000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password
        })
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Registered successfully:', data);
        
        localStorage.setItem('userName', formData.name);
        localStorage.setItem('userEmail', formData.email);
        
        if (data.access_token) {
          login(data.access_token, formData.email, formData.name);
        }
        onSignupSuccess?.(); // ✅ Only call this on success
      } else {
        const errorMessage = Array.isArray(data.detail)
          ? data.detail[0].msg  // First validation error
          : data.detail || 'Registration failed';

        setErrors({ submit: errorMessage });
      }

    } catch (error) {
      setErrors({ submit: 'Failed to create account. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = formData.name && formData.email && formData.password && formData.confirmPassword;

  return (
    <div className="signup-container">
      <div className="signup-wrapper">
        <div className="signup-left">
          <div className="signup-decorative-leaf leaf-top-right">🌿</div>
          <div className="signup-decorative-leaf leaf-bottom-left">🌿</div>
          
          <div className="signup-content">
            <h1 className="signup-title">Digital Escape Room</h1>
            <p className="signup-subtitle">Sign up</p>
            
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className={`form-input ${errors.name ? 'error' : ''}`}
                placeholder="Enter your name"
              />
              {errors.name && <p className="error-message">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`form-input ${errors.email ? 'error' : ''}`}
                placeholder="Enter your email"
              />
              {errors.email && <p className="error-message">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={`form-input ${errors.password ? 'error' : ''}`}
                placeholder="••••••••••••"
              />
              {errors.password && <p className="error-message">{errors.password}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                placeholder="••••••••••••"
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
              disabled={!isFormValid || isSubmitting}
              className={`signup-button ${isFormValid && !isSubmitting ? 'active' : 'disabled'}`}
            >
              {isSubmitting ? (
                <>
                  <span className="loading-spinner"></span>
                  Creating Account...
                </>
              ) : (
                'Sign up'
              )}
            </button>
            
            <p className="signup-footer">
              Have an account?{' '}
              <a 
                href="#" 
                onClick={(e) => { 
                  e.preventDefault(); 
                  onLoginClick?.();
                }}
              >
                Log in
              </a>
            </p>
          </div>
        </div>

        <div className="signup-right">
          <img 
            src="https://images.unsplash.com/photo-1497250681960-ef046c08a56e?w=800" 
            alt="Plant decoration"
            className="signup-plant-image"
          />
        </div>
      </div>
    </div>
  );
};

export default EducatorSignup;