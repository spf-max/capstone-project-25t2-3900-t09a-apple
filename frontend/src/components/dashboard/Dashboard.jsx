import React, { useState, useEffect } from 'react';
import {
  Home,
  BarChart3,
  Plus,
  Settings,
  LogOut,
  Eye,
  Share2,
  BarChart,
  ToggleLeft,
  ToggleRight,
  Edit2,
  Trash2
} from 'lucide-react';
import './Dashboard.css';

import GameTemplateSelector from './GameTemplateSelector';
import CreateGame from './GameCreatePage';
import EditGamePage from './EditGamePage';
import ConfirmModal from '../modals/ConfirmModal';
import SuccessModal from '../modals/SuccessModal';
import SettingPage from './SettingPage';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';

const Dashboard = () => {
  const { logout, user } = useAuth();
  const [activeView, setActiveView] = useState('games');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gameToDelete, setGameToDelete] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [editingRoom, setEditingRoom] = useState(null);

  const loadRooms = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.fetchRooms();
      setRooms(data.map(r => ({
        id: r.id.toString(),
        title: r.name,
        category: r.category || 'N/A',
        level: r.level || 'Easy',
        status: r.is_active ? 'Active' : 'Closed',
        isActive: r.is_active,
        created: r.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10)
      })));
    } catch {
      setError('Failed to load games');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const handleRetry = () => {
    loadRooms();
  };

  const toggleRoomActive = (roomId) => {
    setRooms(prevRooms =>
      prevRooms.map(room =>
        room.id === roomId
          ? { ...room, isActive: !room.isActive }
          : room
      )
    );
  };

  const handleLogout = () => {
    logout();
    window.location.reload();
  };

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    setActiveView('create-form');
  };

  const handleCreateGame = (gameData) => {
    setRooms(prev => [
      ...prev,
      {
        id: gameData.id,
        title: gameData.title,
        category: gameData.category,
        level: gameData.level,
        status: gameData.status,
        isActive: gameData.isActive,
        created: gameData.created
      }
    ]);
    setSelectedTemplate(null);
    setActiveView('games');
    setSuccessMessage(`Game "${gameData.title}" created successfully!`);
    setShowSuccessModal(true);
  };

  const handleBackToTemplates = () => {
    setSelectedTemplate(null);
    setActiveView('create');
  };

  const handleBackToGames = () => {
    setSelectedTemplate(null);
    setActiveView('games');
  };

  const handleDelete = (game) => {
    setGameToDelete(game);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!gameToDelete) return;
    try {
      await api.deleteRoom(gameToDelete.id);
      setRooms(prevRooms =>
        prevRooms.filter(room => room.id !== gameToDelete.id)
      );

      setSuccessMessage(`Game "${gameToDelete.title}" has been deleted successfully!`);
      setShowSuccessModal(true);
      setGameToDelete(null);
      setShowDeleteModal(false);
    } catch (error) {
      setError(error.message || 'Failed to delete game. Please try again later.');
    }
  };

  const handleDeleteCancel = () => {
    setGameToDelete(null);
    setShowDeleteModal(false);
  };

  const menuItems = [
    { icon: BarChart3, label: 'Game List', id: 'games' },
    { icon: Plus, label: 'Create Games', id: 'create' },
    { icon: Home, label: 'Join Games', id: 'join' },
    { icon: Settings, label: 'Setting', id: 'settings' }
  ];

  return (
    <div className="dashboard-container">
      <div className="dashboard-card">
        <div className="dashboard-layout">
          <div className="sidebar">
            <div className="user-info">
              <div 
                className="user-avatar"
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveView('settings')}
              >
                <img
                  src="https://s7d1.scene7.com/is/image/CENODS/10301-feature12-illus?$responsive$&wid=700&qlt=90,0&resMode=sharp2"
                  alt="user avatar"
                />
              </div>
              <h3 
                className="user-name"
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveView('settings')}
              >
                {user.name}
              </h3>
              <p className="user-level">LV 1</p>
            </div>

            <nav className="menu-nav">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id ||
                  (item.id === 'create' && (activeView === 'create-form'));
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'create') {
                        setSelectedTemplate(null);
                        setActiveView('create');
                      } else {
                        setActiveView(item.id);
                      }
                    }}
                    className={`menu-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button className="menu-item logout-button" onClick={handleLogout}>
              <LogOut />
              <span>Logout</span>
            </button>
          </div>

          <div className="main-content">
            {activeView === 'games' && (
              <div>
                <h1 className="page-title">My Game List</h1>

                <div className="games-table-container">
                  {isLoading && (
                    <div className="loading-container">
                      <div className="loading-icon"></div>
                    </div>
                  )}

                  {error && (
                    <div className="error-box">
                      {error}
                      <button onClick={handleRetry}>Retry</button>
                    </div>
                  )}

                  {!isLoading && !error && rooms.length === 0 && (
                    <div className="empty-state">
                      <div className="empty-icon">🎮</div>
                      <h3 className="empty-title">No games yet</h3>
                      <p className="empty-message">Create your first escape room to get started!</p>
                      <button
                        className="create-button"
                        onClick={() => setActiveView('create')}
                      >
                        <Plus className="button-icon" />
                        Create New Game
                      </button>
                    </div>
                  )}

                  {!isLoading && !error && rooms.length > 0 && (
                    <table className="games-table">
                      <thead>
                        <tr>
                          <th>Game Title</th>
                          <th>Category</th>
                          <th>Level</th>
                          <th>Created</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rooms.map((room) => (
                          <tr key={room.id}>
                            <td>
                              <div className="game-name">
                                <span className="status-dot"></span>
                                {room.title}
                              </div>
                            </td>
                            <td>
                              <span className={`category-badge ${room.category.toLowerCase()}`}>
                                {room.category}
                              </span>
                            </td>
                            <td>
                              <div className={`level-badge ${room.level.toLowerCase()}`}>
                                {room.level === 'Easy' && '⭐'}
                                {room.level === 'Medium' && '⭐⭐'}
                                {room.level === 'Hard' && '⭐⭐⭐'}
                                <span>{room.level}</span>
                              </div>
                            </td>
                            <td>{room.created}</td>
                            <td>
                              <button
                                className={`status-toggle ${room.isActive ? 'active' : 'inactive'}`}
                                onClick={() => toggleRoomActive(room.id)}
                              >
                                {room.isActive ? (
                                  <>
                                    <ToggleRight className="toggle-icon" />
                                    <span>Active</span>
                                  </>
                                ) : (
                                  <>
                                    <ToggleLeft className="toggle-icon" />
                                    <span>Closed</span>
                                  </>
                                )}
                              </button>
                            </td>
                            <td>
                              <div className="action-buttons">
                                <button className="action-button preview" title="Preview">
                                  <Eye className="button-icon" />
                                  <span>Preview</span>
                                </button>
                                <button className="action-button edit" title="Edit" onClick={() => {
                                  setEditingRoom(room);
                                  setActiveView('edit');
                                }}>
                                  <Edit2 className="button-icon" />
                                  <span>Edit</span>
                                </button>
                                <button className="action-button analytics" title="Game Results">
                                  <BarChart className="button-icon" />
                                  <span>Results</span>
                                </button>
                                <button className="action-button share" title="Share">
                                  <Share2 className="button-icon" />
                                  <span>Share</span>
                                </button>
                                <button
                                  className="action-button delete"
                                  title="Delete"
                                  onClick={() => handleDelete(room)}
                                >
                                  <Trash2 className="button-icon" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {activeView === 'create' && (
              <GameTemplateSelector
                onBack={handleBackToGames}
                onSelectTemplate={handleTemplateSelect}
              />
            )}

            {activeView === 'edit' && (
              <EditGamePage
                room={editingRoom}
                onBack={() => {
                  setActiveView('games');
                  setEditingRoom(null);
                }}
                onSave={(updatedRoom) => {
                  setRooms(rs => rs.map(r =>
                    r.id === updatedRoom.id ? updatedRoom : r
                  ));
                  setSuccessMessage(`Game "${updatedRoom.title}" updated successfully!`);
                  setShowSuccessModal(true);
                  setActiveView('games');
                  setEditingRoom(null);
                }}
              />
            )}

            {activeView === 'create-form' && (
              <CreateGame
                onBack={handleBackToTemplates}
                onSave={handleCreateGame}
                selectedTemplate={selectedTemplate}
              />
            )}

            {activeView === 'settings' && (
              <SettingPage />
            )}
          </div>
        </div>
      </div>
      
      <SuccessModal
        show={showSuccessModal}
        onHide={() => setShowSuccessModal(false)}
        title="Success"
        message={successMessage}
      />
      
      <ConfirmModal
        show={showDeleteModal}
        onHide={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Game"
        message="Are you sure you want to delete this game:"
        itemName={gameToDelete?.title}
      />
    </div>
  );
};

export default Dashboard;