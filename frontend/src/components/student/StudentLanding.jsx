import React, { useState } from 'react';
import { AlertCircle, Users, GamepadIcon } from 'lucide-react';
import './StudentLanding.css';

const StudentLanding = ({ onJoinRoom, isLoading = false }) => {
  const [roomCode, setRoomCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [error, setError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Basic validation
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }

    if (!studentName.trim()) {
      setError('Please enter your name');
      return;
    }

    if (roomCode.length < 4) {
      setError('Room code must be at least 4 characters');
      return;
    }

    setIsValidating(true);

    try {
      // Call the parent handler to join the room
      await onJoinRoom({
        code: roomCode.trim().toUpperCase(),
        studentName: studentName.trim()
      });
    } catch (err) {
      setError(err.message || 'Failed to join room. Please check your room code.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (value.length <= 8) {
      setRoomCode(value);
      setError('');
    }
  };

  const handleNameChange = (e) => {
    setStudentName(e.target.value);
    setError('');
  };

  return (
    <div className="student-landing">
      <div className="student-landing-container">
        <div className="student-landing-card">
          {/* Header */}
          <div className="student-header">
            <div className="student-icon">
              <GamepadIcon size={48} />
            </div>
            <h1 className="student-title">Join Escape Room</h1>
            <p className="student-subtitle">
              Enter the room code provided by your educator to join the learning adventure
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="student-form">
            <div className="form-group">
              <label htmlFor="studentName" className="form-label">
                <Users size={18} />
                Your Name
              </label>
              <input
                id="studentName"
                type="text"
                value={studentName}
                onChange={handleNameChange}
                placeholder="Enter your name"
                className="form-input"
                disabled={isLoading || isValidating}
                maxLength={50}
              />
            </div>

            <div className="form-group">
              <label htmlFor="roomCode" className="form-label">
                Room Code
              </label>
              <input
                id="roomCode"
                type="text"
                value={roomCode}
                onChange={handleCodeChange}
                placeholder="Enter room code"
                className="form-input code-input"
                disabled={isLoading || isValidating}
                autoComplete="off"
              />
              <div className="code-hint">
                Room codes are 4-8 characters (letters and numbers)
              </div>
            </div>

            {error && (
              <div className="error-message">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="join-button"
              disabled={isLoading || isValidating || !roomCode.trim() || !studentName.trim()}
            >
              {isValidating ? (
                <>
                  <div className="spinner"></div>
                  Joining Room...
                </>
              ) : (
                'Join Room'
              )}
            </button>
          </form>

          {/* Info Section */}
          <div className="info-section">
            <h3>How to Join:</h3>
            <ol>
              <li>Enter your name as you'd like it displayed</li>
              <li>Ask your educator for the room code</li>
              <li>Enter the code and click "Join Room"</li>
              <li>Wait for the game to begin!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentLanding;