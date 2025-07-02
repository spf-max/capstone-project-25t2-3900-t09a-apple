import api from '../utils/api';

class StudentService {
  constructor() {
    this.currentSession = null;
  }

  /**
   * Validate room code and join room
   * @param {string} roomCode - The room code to validate
   * @param {string} studentName - The student's name
   * @returns {Promise<Object>} - Room information and session data
   */
  async joinRoom(roomCode, studentName) {
    try {
      // Validate inputs
      if (!roomCode || !studentName) {
        throw new Error('Room code and student name are required');
      }

      if (roomCode.length < 4 || roomCode.length > 8) {
        throw new Error('Room code must be 4-8 characters long');
      }

      // Call API to validate room code and join
      const response = await api.post('/student/join-room', {
        room_code: roomCode.toUpperCase(),
        student_name: studentName.trim()
      });

      // Store session information
      this.currentSession = {
        roomId: response.data.room_id,
        roomCode: roomCode.toUpperCase(),
        studentName: studentName.trim(),
        sessionId: response.data.session_id,
        joinedAt: new Date().toISOString(),
        roomInfo: response.data.room_info
      };

      // Store in localStorage for persistence
      localStorage.setItem('studentSession', JSON.stringify(this.currentSession));

      return this.currentSession;
    } catch (error) {
      // Handle different types of errors
      if (error.response?.status === 404) {
        throw new Error('Room code not found. Please check the code and try again.');
      } else if (error.response?.status === 403) {
        throw new Error('This room is not currently accepting students.');
      } else if (error.response?.status === 409) {
        throw new Error('A student with this name has already joined this room.');
      } else if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      } else {
        throw new Error('Failed to join room. Please try again.');
      }
    }
  }

  /**
   * Get current session information
   * @returns {Object|null} - Current session data or null
   */
  getCurrentSession() {
    if (!this.currentSession) {
      // Try to restore from localStorage
      try {
        const stored = localStorage.getItem('studentSession');
        if (stored) {
          this.currentSession = JSON.parse(stored);
        }
      } catch (error) {
        console.error('Failed to restore session from localStorage:', error);
        localStorage.removeItem('studentSession');
      }
    }
    return this.currentSession;
  }

  /**
   * Leave the current room
   */
  async leaveRoom() {
    if (!this.currentSession) {
      return;
    }

    try {
      await api.post('/student/leave-room', {
        session_id: this.currentSession.sessionId
      });
    } catch (error) {
      console.error('Failed to notify server of room leave:', error);
    } finally {
      // Clear session data regardless of API call success
      this.currentSession = null;
      localStorage.removeItem('studentSession');
    }
  }

  /**
   * Check if student is currently in a room
   * @returns {boolean}
   */
  isInRoom() {
    return this.getCurrentSession() !== null;
  }

  /**
   * Validate room code format
   * @param {string} code - Room code to validate
   * @returns {Object} - Validation result
   */
  validateRoomCode(code) {
    const errors = [];

    if (!code) {
      errors.push('Room code is required');
    } else {
      const trimmedCode = code.trim();
      
      if (trimmedCode.length < 4) {
        errors.push('Room code must be at least 4 characters');
      }
      
      if (trimmedCode.length > 8) {
        errors.push('Room code cannot exceed 8 characters');
      }
      
      if (!/^[A-Z0-9]+$/.test(trimmedCode.toUpperCase())) {
        errors.push('Room code can only contain letters and numbers');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate student name
   * @param {string} name - Student name to validate
   * @returns {Object} - Validation result
   */
  validateStudentName(name) {
    const errors = [];

    if (!name) {
      errors.push('Student name is required');
    } else {
      const trimmedName = name.trim();
      
      if (trimmedName.length < 1) {
        errors.push('Student name cannot be empty');
      }
      
      if (trimmedName.length > 50) {
        errors.push('Student name cannot exceed 50 characters');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get room status and information
   */
  async getRoomStatus() {
    if (!this.currentSession) {
      throw new Error('No active session');
    }

    try {
      const response = await api.get(`/student/room-status/${this.currentSession.sessionId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Room session no longer exists');
      }
      throw new Error('Failed to get room status');
    }
  }
}

// Create and export a singleton instance
const studentService = new StudentService();
export default studentService;