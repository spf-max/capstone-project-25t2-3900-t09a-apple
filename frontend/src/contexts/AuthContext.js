import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../utils/api';
import { getAvatarSeed } from '../utils/getAvatarSeed';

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
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [avatarSeed, setAvatarSeed] = useState('default');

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
        // Load avatar URL from localStorage
        const savedAvatarUrl = localStorage.getItem(`avatar-url-${userEmail}`);
        setAvatarUrl(savedAvatarUrl);
        // Initialize avatar seed
        setAvatarSeed(getAvatarSeed(userEmail));
      }
    }
    setIsLoading(false);
  };

  const login = (token, email) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userEmail', email);
    setIsAuthenticated(true);
    setUser({ email, name: localStorage.getItem('userName') });
    // Load avatar URL for the logged-in user
    const savedAvatarUrl = localStorage.getItem(`avatar-url-${email}`);
    setAvatarUrl(savedAvatarUrl);
    // Initialize avatar seed
    setAvatarSeed(getAvatarSeed(email));
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');

    // Note: We intentionally do NOT remove the avatar seed so it persists across login sessions
    // This ensures the user maintains the same generated avatar each time they log in

    setIsAuthenticated(false);
    setUser(null);
    setAvatarUrl(null);
    setAvatarSeed('default');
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

  const updateAvatar = (newAvatarUrl) => {
    setAvatarUrl(newAvatarUrl);
    if (user?.email && newAvatarUrl) {
      localStorage.setItem(`avatar-url-${user.email}`, newAvatarUrl);
    } else if (user?.email && !newAvatarUrl) {
      localStorage.removeItem(`avatar-url-${user.email}`);
    }
  };

  const generateNewAvatarSeed = () => {
    const newSeed = Math.random().toString(36).substring(2, 15);
    setAvatarSeed(newSeed);
    if (user?.email) {
      localStorage.setItem(`avatar-seed-${user.email}`, newSeed);
    }
    return newSeed;
  };

  const value = {
    isAuthenticated,
    isLoading,
    user,
    avatarUrl,
    avatarSeed,
    login,
    logout,
    checkAuthStatus,
    getAuthHeader,
    updateUserProfile,
    updateUserPassword,
    updateAvatar,
    generateNewAvatarSeed
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};