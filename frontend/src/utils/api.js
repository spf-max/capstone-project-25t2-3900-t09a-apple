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

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        window.location.href = '/';
        throw new Error('Session expired. Please log in again.');
      }

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Request failed');
      }
      
      return data;
    } catch (error) {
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
}

export default new ApiClient();