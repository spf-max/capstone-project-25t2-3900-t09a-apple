import React, { useState, useEffect } from 'react';
import StudentLanding from './StudentLanding';
import StudentSession from './StudentSession';
import studentService from '../../services/studentService';

const Student = () => {
  const [currentView, setCurrentView] = useState('landing');
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if there's an existing session
    const existingSession = studentService.getCurrentSession();
    if (existingSession) {
      setSession(existingSession);
      setCurrentView('session');
    }
    setIsLoading(false);
  }, []);

  const handleJoinRoom = async ({ code, studentName }) => {
    try {
      const newSession = await studentService.joinRoom(code, studentName);
      setSession(newSession);
      setCurrentView('session');
    } catch (error) {
      // Error is handled in StudentLanding component
      throw error;
    }
  };

  const handleLeaveRoom = () => {
    setSession(null);
    setCurrentView('landing');
  };

  if (isLoading) {
    return (
      <div style={{ 
        height: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner large"></div>
          <p style={{ color: 'white', marginTop: '16px' }}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {currentView === 'landing' && (
        <StudentLanding 
          onJoinRoom={handleJoinRoom}
          isLoading={isLoading}
        />
      )}
      
      {currentView === 'session' && session && (
        <StudentSession 
          session={session}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </>
  );
};

export default Student;