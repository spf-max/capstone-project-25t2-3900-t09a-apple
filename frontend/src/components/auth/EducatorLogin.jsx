import { useState } from 'react';
import './EducatorLogin.css';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../utils/api';

const EducatorLogin = ({ onLoginSuccess, onSignupClick, onForgotPasswordClick }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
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
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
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
      const data = await apiClient.post('/login', {
        email: formData.email,
        password: formData.password
      });
      
      // Save user name to localStorage immediately
      if (data.user && data.user.name) {
        localStorage.setItem('userName', data.user.name);
      }
      await login(data.access_token, formData.email);
      onLoginSuccess?.();
    } catch (error) {
        console.error('Login error:', error);

        const status = error?.response?.status ?? error?.status;
        const isNetwork = status == null;

        if (isNetwork) {
          setErrors({ submit: 'Server error. Please try again' });
        } else {
          setErrors({ submit: 'Invalid credentials' });
        }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    onForgotPasswordClick?.();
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