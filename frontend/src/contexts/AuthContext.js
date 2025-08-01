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

  const checkAuthStatus = async () => {
    const token = localStorage.getItem('token');
    const userEmail = localStorage.getItem('userEmail');
    const userName = localStorage.getItem('userName');
    
    if (token) {
      try {
        // Try to fetch user profile from backend to get current user data
        const userProfile = await api.getUserProfile();
        setIsAuthenticated(true);
        setUser({ 
          id: userProfile.id,
          email: userProfile.email, 
          name: userProfile.name,
          level: userProfile.level || 1,
          total_score: userProfile.total_score || 0
        });
        
        // Update localStorage with fetched data
        localStorage.setItem('userEmail', userProfile.email);
        localStorage.setItem('userName', userProfile.name);
        
        // Load avatar URL from localStorage
        const savedAvatarUrl = localStorage.getItem(`avatar-url-${userProfile.email}`);
        setAvatarUrl(savedAvatarUrl);
        // Initialize avatar seed
        setAvatarSeed(getAvatarSeed(userProfile.email));
      } catch (error) {
        console.error('Failed to fetch user profile from backend:', error);
        // If profile fetch fails, fall back to localStorage
        
        
        if (userEmail && userName) {
          setIsAuthenticated(true);
          setUser({ 
            email: userEmail, 
            name: userName,
            level: 1,  // Default values when API fails
            total_score: 0
          });
          
          // Load avatar URL from localStorage
          const savedAvatarUrl = localStorage.getItem(`avatar-url-${userEmail}`);
          setAvatarUrl(savedAvatarUrl);
          // Initialize avatar seed
          setAvatarSeed(getAvatarSeed(userEmail));
        } else {
          // If no localStorage data, clear auth state
          localStorage.removeItem('token');
          localStorage.removeItem('userEmail');
          localStorage.removeItem('userName');
          setIsAuthenticated(false);
          setUser(null);
        }
      }
    }
    setIsLoading(false);
  };

  const login = async (token, email) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userEmail', email);
    setIsAuthenticated(true);
    
    try {
      // Fetch user profile to get the user's name and achievement data
      const userProfile = await api.getUserProfile();
      
      setUser({ 
        email: userProfile.email, 
        name: userProfile.name,
        level: userProfile.level || 1,
        total_score: userProfile.total_score || 0
      });
      
      // Update localStorage with fetched data
      localStorage.setItem('userName', userProfile.name);
      
      
      // Load avatar URL for the logged-in user
      const savedAvatarUrl = localStorage.getItem(`avatar-url-${userProfile.email}`);
      setAvatarUrl(savedAvatarUrl);
      // Initialize avatar seed
      setAvatarSeed(getAvatarSeed(userProfile.email));
    } catch (error) {
      console.error('Failed to fetch user profile during login:', error);
      // Fallback to localStorage if available
      const savedUserName = localStorage.getItem('userName');
      setUser({ 
        email, 
        name: savedUserName,
        level: 1,  // Default values when API fails
        total_score: 0
      });
      // Load avatar URL for the logged-in user
      const savedAvatarUrl = localStorage.getItem(`avatar-url-${email}`);
      setAvatarUrl(savedAvatarUrl);
      // Initialize avatar seed
      setAvatarSeed(getAvatarSeed(email));
    }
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
      
      // If email changed, migrate avatar data
      if (isEmailChanged && user?.email) {
        const oldAvatarUrl = localStorage.getItem(`avatar-url-${user.email}`);
        const oldAvatarSeed = localStorage.getItem(`avatar-seed-${user.email}`);
        
        if (oldAvatarUrl) {
          localStorage.setItem(`avatar-url-${updatedUser.email}`, oldAvatarUrl);
          localStorage.removeItem(`avatar-url-${user.email}`);
        }
        if (oldAvatarSeed) {
          localStorage.setItem(`avatar-seed-${updatedUser.email}`, oldAvatarSeed);
          localStorage.removeItem(`avatar-seed-${user.email}`);
        }
      }
  
      setUser({
        email: updatedUser.email,
        name: updatedUser.name,
      });
  
      return { isEmailChanged, success: true };
  
    } catch (error) {
      console.error('Backend update failed:', error);
      
      // Even if backend fails, save to localStorage for offline use
      localStorage.setItem('userEmail', email);
      localStorage.setItem('userName', name);
      
      const isEmailChanged = email !== user?.email;
      
      // If email changed, migrate avatar data
      if (isEmailChanged && user?.email) {
        const oldAvatarUrl = localStorage.getItem(`avatar-url-${user.email}`);
        const oldAvatarSeed = localStorage.getItem(`avatar-seed-${user.email}`);
        
        if (oldAvatarUrl) {
          localStorage.setItem(`avatar-url-${email}`, oldAvatarUrl);
          localStorage.removeItem(`avatar-url-${user.email}`);
        }
        if (oldAvatarSeed) {
          localStorage.setItem(`avatar-seed-${email}`, oldAvatarSeed);
          localStorage.removeItem(`avatar-seed-${user.email}`);
        }
      }
      
      setUser({
        email: email,
        name: name,
      });
      
      
      return { isEmailChanged, success: true };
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
      try {
        localStorage.setItem(`avatar-url-${user.email}`, newAvatarUrl);
      } catch (error) {
        console.error('Failed to store avatar in localStorage:', error);
        // Storage failed, but continue with the avatar update in state
      }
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

  const refreshUserProfile = async () => {
    try {
      const userProfile = await api.getUserProfile();
      setUser(prevUser => ({
        ...prevUser,
        level: userProfile.level || 1,
        total_score: userProfile.total_score || 0
      }));
      return userProfile;
    } catch (error) {
      console.error('Failed to refresh user profile:', error);
      throw error;
    }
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
    generateNewAvatarSeed,
    refreshUserProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};