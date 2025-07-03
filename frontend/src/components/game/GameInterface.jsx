import React, { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import './GameInterface.css';

const GameInterface = ({ session, onLeaveRoom }) => {
  // State for controlling the leave confirmation dialog
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);

  // Show leave confirmation dialog
  const handleLeaveClick = () => {
    setShowLeaveDialog(true);
  };

  // Confirm leave action - closes the game window
  const handleConfirmLeave = () => {
    window.close();
  };

  // Cancel leave action - hide dialog
  const handleCancelLeave = () => {
    setShowLeaveDialog(false);
  };

  return (
    <div className="game-interface">
      <div className="game-container">
        {/* Game header with player information */}
        <div className="game-header">
          <div className="player-info">
            <h2>{session.studentName}</h2>
            <span className="room-code">Room: {session.roomCode}</span>
          </div>
        </div>
        
        {/* Game footer with leave button */}
        <div className="game-footer">
          <button className="leave-game-btn" onClick={handleLeaveClick}>
            <LogOut size={18} />
            Leave Game
          </button>
        </div>
      </div>

      {/* Leave confirmation modal dialog */}
      {showLeaveDialog && (
        <div className="dialog-overlay">
          <div className="dialog-content">
            <div className="dialog-header">
              <h3>Leave Game?</h3>
              <button className="dialog-close" onClick={handleCancelLeave}>
                <X size={20} />
              </button>
            </div>
            <div className="dialog-body">
              <p>Are you sure you want to leave the game? This will close the window and you'll need to rejoin using the room code.</p>
            </div>
            <div className="dialog-actions">
              <button className="dialog-btn dialog-btn-cancel" onClick={handleCancelLeave}>
                Stay in Game
              </button>
              <button className="dialog-btn dialog-btn-confirm" onClick={handleConfirmLeave}>
                <LogOut size={16} />
                Leave Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameInterface;