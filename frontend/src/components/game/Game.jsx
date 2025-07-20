/**
 * Game Component - Fullscreen game page
 * Handles URL parameters and renders the game interface
 */
import React, { useState, useEffect } from 'react';
import GameInterface from './GameInterface';
import api from '../../utils/api';
import './Game.css';

const Game = () => {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Check URL parameters on component mount
  useEffect(() => {
    const fetchGameData = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const roomId = urlParams.get('room');
      const studentName = urlParams.get('name');
      const isPreview = urlParams.get('preview') === 'true';
      
      try {
        if (isPreview && roomId) {
          // Dashboard preview mode - fetch actual game data
          const gameData = await api.get(`/room/${roomId}/game-data`);
          const sessionData = {
            roomCode: gameData.room_code || roomId,
            studentName: decodeURIComponent(studentName),
            joinedAt: new Date().toISOString(),
            isPreview: true,
            isDashboardPreview: true,
            gameData: gameData
          };
          setSession(sessionData);
        } else if (isPreview) {
          // Game Editor preview mode - load data from localStorage
          const previewData = localStorage.getItem('previewGameData');
          if (previewData) {
            const gameData = JSON.parse(previewData);
            const sessionData = {
              roomCode: 'PREVIEW',
              studentName: decodeURIComponent(studentName),
              joinedAt: new Date().toISOString(),
              isPreview: true,
              gameData: gameData
            };
            setSession(sessionData);
          } else {
            setError('Preview data not found. Please return to the game editor.');
          }
        } else if (roomId && studentName) {
          // Regular game mode - fetch actual game data
          console.log('🎮 [DEBUG] Fetching game data for room:', roomId);
          const gameData = await api.get(`/room/${roomId}/game-data`);
          console.log('🎮 [DEBUG] Received game data:', {
            room_id: gameData.room_id,
            scenes_count: gameData.scenes?.length || 0,
            puzzles_count: gameData.puzzles?.length || 0,
            scenes: gameData.scenes,
            puzzles: gameData.puzzles
          });
          
          const sessionData = {
            roomCode: gameData.room_code || roomId,
            studentName: decodeURIComponent(studentName),
            joinedAt: new Date().toISOString(),
            gameData: gameData
          };
          console.log('🎮 [DEBUG] Setting session data:', sessionData);
          setSession(sessionData);
        } else {
          setError('Invalid game link. Please check with your educator.');
        }
      } catch (err) {
        console.error('Failed to fetch game data:', err);
        setError(err.message || 'Failed to load game. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchGameData();
  }, []);

  // Handle leaving the game
  const handleLeaveGame = () => {
    // Close the window
    window.close();
  };

  // Show loading screen
  if (isLoading) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        <div style={{ textAlign: 'center', color: 'white' }}>
          <div className="game-loading-spinner" style={{
            width: '40px',
            height: '40px',
            border: '4px solid rgba(255, 255, 255, 0.3)',
            borderTop: '4px solid white',
            borderRadius: '50%',
            margin: '0 auto 16px'
          }}></div>
          <p>Loading game...</p>
        </div>
      </div>
    );
  }

  // Show error screen
  if (error) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: '20px'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '16px',
          padding: '40px',
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%'
        }}>
          <h2 style={{ color: '#e53e3e', margin: '0 0 16px 0' }}>Game Access Error</h2>
          <p style={{ color: '#4a5568', margin: '0 0 24px 0' }}>{error}</p>
          <button
            onClick={() => window.close()}
            style={{
              background: '#667eea',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  // Show game interface
  return (
    <div style={{ height: '100vh' }}>
      <GameInterface 
        session={session}
        onLeaveRoom={handleLeaveGame}
      />
    </div>
  );
};

export default Game;