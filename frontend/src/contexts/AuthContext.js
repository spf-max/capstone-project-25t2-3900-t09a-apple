import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = () => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
      const userEmail = localStorage.getItem('userEmail');
      const userName = localStorage.getItem('userName');
      if (userEmail) {
        setUser({ email: userEmail, name: userName });
      }
    }
    setIsLoading(false);
  };

  const login = (token, email) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userEmail', email);
    setIsAuthenticated(true);
    setUser({ email, name: localStorage.getItem('userName') });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');

    const email = localStorage.getItem('userEmail');
    if (email) {
      sessionStorage.removeItem(`avatar-seed-${email}`);
    }

    setIsAuthenticated(false);
    setUser(null);
  };

  const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const updateUserProfile = async ({ name, email }) => {
    try {
      const updatedUser = await api.updateUserProfile({ name, email });
  
      if (updatedUser.email) {
        localStorage.setItem('userEmail', updatedUser.email);
      }
      if (updatedUser.name) {
        localStorage.setItem('userName', updatedUser.name);
      }
  
      const isEmailChanged = updatedUser.email !== user?.email;
  
      setUser({
        email: updatedUser.email,
        name: updatedUser.name,
      });
  
      return { isEmailChanged, success: true };
  
    } catch (error) {
      console.error('Error updating profile:', error);
      return { isEmailChanged: false, success: false, error: error.message };
    }
  };
  
  const updateUserPassword = async ({ currentPassword, newPassword }) => {
    try {
      await api.updateUserPassword({
        old_password: currentPassword,
        new_password: newPassword,
      });
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  };

  const value = {
    isAuthenticated,
    isLoading,
    user,
    login,
    logout,
    checkAuthStatus,
    getAuthHeader,
    updateUserProfile,
    updateUserPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};