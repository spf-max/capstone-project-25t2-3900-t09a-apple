const API_BASE_URL = 'http://localhost:8000/api';

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  getAuthHeaders() {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    };

    console.log('API Request:', {
      url,
      method: config.method || 'GET',
      headers: config.headers,
      body: config.body
    });

    try {
      const response = await fetch(url, config);
      console.log('API Response status:', response.status);
      
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        window.location.href = '/';
        throw new Error('Session expired. Please log in again.');
      }

      let data;
      const responseText = await response.text();
      console.log('Raw response text:', responseText);
      
      try {
        data = responseText ? JSON.parse(responseText) : {};
        console.log('API Response data:', data);
      } catch (jsonError) {
        console.error('Failed to parse JSON response:', jsonError);
        throw new Error(`Invalid JSON response from server: ${responseText}`);
      }
      
      if (!response.ok) {
        console.error('API Error - Status:', response.status, 'Data:', data);
        const errorMessage = data.detail || data.message || data.error || `Server error: ${response.status}`;
        throw new Error(errorMessage);
      }
      
      return data;
    } catch (error) {
      console.error('API Request failed:', error);
      throw error;
    }
  }

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
  fetchRooms() {
    return this.get('/rooms');
  }

  fetchRoom(roomId) {
    return this.get(`/room/${roomId}/game-data`);
  }

  createRoom(payload) {
    return this.post('/room', payload);
  }

  updateRoom(id, payload) {
    return this.put(`/room/${id}`, payload);
  }

  deleteRoom(id) {
    return this.delete(`/room/${id}`);
  }

  updateUserProfile(profileData) {
    return this.put('/users/profile', profileData);
  }

  updateUserPassword(passwordData) {
    return this.put('/users/change-password', passwordData);
  }

  getUserProfile() {
    return this.get('/users/profile');
  }

  forgotPassword(email) {
    return this.post('/request-password-reset', { email });
  }

  resetPassword(token, newPassword) {
    return this.post('/reset-password', { token, new_password: newPassword });
  }

  // Room PIN/Share Code methods
  generateShareCode(roomId) {
    return this.post(`/rooms/${roomId}/share-code`);
  }

  getShareCode(roomId) {
    return this.get(`/rooms/${roomId}/share-code`);
  }

  validateRoomCode(roomCode) {
    return this.get(`/rooms/validate/${roomCode}`);
  }

  joinRoomWithCode(roomCode) {
    return this.post('/rooms/join', { room_code: roomCode });
  }

  getPuzzleByHotspot(hotspotId) {
    return this.get(`/hotspots/${hotspotId}/puzzle`);
  }

  createPuzzle(puzzleData) {
    console.log(`📡 [API DEBUG] Creating puzzle:`, {
      type: puzzleData.type,
      question: puzzleData.question.substring(0, 30) + '...',
      room_id: puzzleData.room_id,
      options_count: puzzleData.options ? puzzleData.options.length : 0
    });
    return this.post('/puzzles', puzzleData);
  }

  updatePuzzle(puzzleId, puzzleData) {
    return this.put(`/puzzles/${puzzleId}`, puzzleData);
  }

  deletePuzzle(puzzleId) {
    return this.delete(`/puzzles/${puzzleId}`);
  }

  createHotspots(hotspots) {
    return this.post('/hotspots/batch', hotspots);
  }

  updateHotspot(hotspotId, hotspotData) {
    return this.put(`/hotspots/${hotspotId}`, hotspotData);
  }

  createHotspot(hotspotData) {
    return this.post('/hotspots', hotspotData);
  }
  
  deleteHotspot(hotspotId) {
    return this.delete(`/hotspots/${hotspotId}`);
  }

  createClue(clueData) {
    return this.post('/clues', clueData);
  }
  
  updateClue(clueId, clueData) {
    return this.put(`/clues/${clueId}`, clueData);
  }
  
  deleteClue(clueId) {
    return this.delete(`/clues/${clueId}`);
  }

  getClue(clueId) {
    return this.get(`/clues/${clueId}`);
  }
  
  createInteraction(interactionData) {
    return this.post('/interactions', interactionData);
  }

  getInteraction(interactionId) {
    return this.get(`/interactions/${interactionId}`);
  }
  
  updateInteraction(interactionId, interactionData) {
    return this.put(`/interactions/${interactionId}`, interactionData);
  }
  
  deleteInteraction(interactionId) {
    return this.delete(`/interactions/${interactionId}`);
  }

  getRoomSummary(roomId) {
    return this.get(`/rooms/${roomId}/summary`);
  }

  // Achievement system API methods
  getUserAchievements() {
    return this.get('/users/achievements');
  }

  getGameResult(userId, participationId) {
    return this.get(`/users/${userId}/game-result/${participationId}`);
  }

  // Game progress update methods
  updateRoomProgress(roomId, progressData) {
    return this.put(`/room-participation/${roomId}/progress`, progressData);
  }

  getUserParticipation(roomId) {
    return this.get(`/users/participation/${roomId}`);
  }

  // Anonymous game session methods for students
  createAnonymousSession(roomId, sessionData) {
    return this.post(`/rooms/${roomId}/anonymous-session`, sessionData);
  }

  getAnonymousGameResults(sessionId) {
    return this.get(`/anonymous-sessions/${sessionId}/results`);
  }

  updateAnonymousSessionProgress(sessionId, progressData) {
    return this.put(`/anonymous-sessions/${sessionId}/progress`, progressData);
  }

  // Template management methods
  saveAsTemplate(templateData) {
    return this.post('/game-templates', templateData);
  }

  getGameTemplates() {
    return this.get('/game-templates');
  }

  getGameTemplate(templateId) {
    return this.get(`/game-templates/${templateId}`);
  }

  loadTemplateAsRoom(templateId) {
    return this.post(`/game-templates/${templateId}/load`);
  }

  deleteGameTemplate(templateId) {
    return this.delete(`/game-templates/${templateId}`);
  }
}

export default new ApiClient();