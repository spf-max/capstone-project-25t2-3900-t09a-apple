import React, { useState, useEffect } from 'react';
import { LogOut, Users, Clock, AlertCircle } from 'lucide-react';
import studentService from '../../services/studentService';
import './StudentSession.css';

const StudentSession = ({ session, onLeaveRoom }) => {
  const [roomStatus, setRoomStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    let intervalId;
    
    const fetchRoomStatus = async () => {
      try {
        const status = await studentService.getRoomStatus();
        setRoomStatus(status);
        setError('');
      } catch (err) {
        setError(err.message);
        if (err.message.includes('no longer exists')) {
          // Room was deleted, automatically leave
          handleLeaveRoom();
        }
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchRoomStatus();

    // Poll for updates every 5 seconds
    intervalId = setInterval(fetchRoomStatus, 5000);

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, []);

  const handleLeaveRoom = async () => {
    setIsLeaving(true);
    try {
      await studentService.leaveRoom();
      onLeaveRoom();
    } catch (err) {
      console.error('Error leaving room:', err);
      // Still leave the room in the UI even if API call fails
      onLeaveRoom();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  if (loading) {
    return (
      <div className="student-session">
        <div className="session-container">
          <div className="loading-state">
            <div className="spinner large"></div>
            <p>Loading room information...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="student-session">
      <div className="session-container">
        {/* Header */}
        <div className="session-header">
          <div className="room-info">
            <h1 className="room-title">
              {roomStatus?.room_name || session.roomInfo?.name || 'Escape Room'}
            </h1>
            <div className="room-details">
              <span className="room-code">Code: {session.roomCode}</span>
              <span className="student-name">
                <Users size={16} />
                {session.studentName}
              </span>
            </div>
          </div>
          
          <button 
            onClick={handleLeaveRoom}
            className="leave-button"
            disabled={isLeaving}
          >
            {isLeaving ? (
              <>
                <div className="spinner small"></div>
                Leaving...
              </>
            ) : (
              <>
                <LogOut size={18} />
                Leave Room
              </>
            )}
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="error-banner">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Room Status */}
        {roomStatus && (
          <div className="room-status">
            <div className="status-card">
              <h3>Room Status</h3>
              <div className="status-info">
                <div className="status-item">
                  <span className="label">Status:</span>
                  <span className={`status-badge ${roomStatus.is_active ? 'active' : 'inactive'}`}>
                    {roomStatus.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                {roomStatus.students_count !== undefined && (
                  <div className="status-item">
                    <span className="label">Students:</span>
                    <span className="value">{roomStatus.students_count}</span>
                  </div>
                )}
                
                <div className="status-item">
                  <span className="label">Joined at:</span>
                  <span className="value">
                    <Clock size={14} />
                    {formatTime(session.joinedAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Game Area */}
            <div className="game-area">
              {roomStatus.is_active ? (
                <div className="game-content">
                  <h3>Game is Active!</h3>
                  <p>Follow your educator's instructions to participate in the escape room.</p>
                  
                  {roomStatus.current_puzzle && (
                    <div className="current-puzzle">
                      <h4>Current Challenge:</h4>
                      <p>{roomStatus.current_puzzle.description}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="waiting-area">
                  <div className="waiting-icon">⏳</div>
                  <h3>Waiting for Game to Start</h3>
                  <p>The educator will start the game when all students have joined.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="instructions">
          <h3>Instructions</h3>
          <ul>
            <li>Stay on this page during the game</li>
            <li>Follow your educator's guidance</li>
            <li>Work together with your classmates</li>
            <li>Ask questions if you need help</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default StudentSession;