import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Trash2,
  MoreHorizontal,
  ChevronDown,
  Users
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
  
  const truncateTitle = (title, maxLength = 30) => {
    return title.length > maxLength 
      ? title.substring(0, maxLength) + '...' 
      : title;
  };
  const [activeView, setActiveView] = useState('active-games');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [gameToDelete, setGameToDelete] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [editingRoom, setEditingRoom] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 300, left: 500 });
  const dropdownRef = useRef(null);
  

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



  // useEffect(() => {
  //   const handleClickOutside = (event) => {
  //     const isDropdownClick = event.target.closest('.dropdown-menu') || 
  //                            event.target.closest('[data-dropdown]');
  //     
  //     const isMoreButtonClick = event.target.closest('.dropdown-container');
  //     
  //     if (!isMoreButtonClick && !isDropdownClick) {
  //       setOpenDropdown(null);
  //     }
  //   };

  //   document.addEventListener('mousedown', handleClickOutside);
  //   return () => {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   };
  // }, []);

  const handleRetry = () => {
    loadRooms();
  };

  const toggleRoomActive = async (roomId) => {
    try {
      const room = rooms.find(r => r.id === roomId);
      const newStatus = !room.isActive;
      
      // Update the room status via API
      // await api.updateRoomStatus(roomId, newStatus);
      
      setRooms(prevRooms =>
        prevRooms.map(room =>
          room.id === roomId
            ? { ...room, isActive: newStatus, status: newStatus ? 'Active' : 'Closed' }
            : room
        )
      );
    } catch (error) {
      setError('Failed to update game status');
    }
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
    setActiveView('active-games');
    setSuccessMessage(`Game "${truncateTitle(gameData.title)}" created successfully!`);
    setShowSuccessModal(true);
  };

  const handleBackToTemplates = () => {
    setSelectedTemplate(null);
    setActiveView('create');
  };

  const handleBackToGames = () => {
    setSelectedTemplate(null);
    setActiveView('active-games');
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

      setSuccessMessage(`Game "${truncateTitle(gameToDelete.title)}" has been deleted successfully!`);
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

  const toggleDropdown = (roomId) => {
    setOpenDropdown(openDropdown === roomId ? null : roomId);
  };

  const handleDropdownAction = (action, room) => {
    setOpenDropdown(null);
    
    switch (action) {
      case 'results':
        // Handle results action
        alert(`View results for: ${room.title}`);
        break;
      case 'share':
        // Handle share action
        alert(`Share game: ${room.title}`);
        break;
      case 'delete':
        handleDelete(room);
        break;
      default:
        break;
    }
  };

  const menuItems = [
    { icon: Home, label: 'Active Games', id: 'active-games' },
    { icon: BarChart3, label: 'All Games', id: 'games' },
    { icon: Users, label: 'Join Games', id: 'join-games' },
    { icon: Plus, label: 'Create Games', id: 'create' },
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
            {activeView === 'active-games' && (
              <div>
                <h1 className="page-title">Active Games</h1>
                <p className="page-subtitle">Currently active escape rooms ready for players</p>
                
                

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

                  {!isLoading && !error && rooms.filter(room => room.isActive).length === 0 && (
                    <div className="empty-state">
                      <div className="empty-icon">🚀</div>
                      <h3 className="empty-title">No active games</h3>
                      <p className="empty-message">Create and activate your first escape room to get started!</p>
                      <button
                        className="create-button"
                        onClick={() => setActiveView('create')}
                      >
                        <Plus className="button-icon" />
                        Create New Game
                      </button>
                    </div>
                  )}

                  {!isLoading && !error && rooms.filter(room => room.isActive).length > 0 && (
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
                        {rooms.filter(room => room.isActive).map((room) => (
                          <tr key={room.id}>
                            <td>
                              <div className="game-name" title={room.title}>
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
                                <button className="action-button preview" title="Preview Game">
                                  <Eye className="button-icon" />
                                  <span>Preview</span>
                                </button>
                                <button className="action-button edit" title="Edit Game" onClick={()=>{
                                  setEditingRoom(room);
                                  setActiveView('edit');
                                }}>
                                  <Edit2 className="button-icon" />
                                  <span>Edit</span>
                                </button>
                                <div className="dropdown-container">
                                  <button 
                                    className="action-button more" 
                                    title="More actions"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const menuWidth = 140;
                                      let left = rect.right - menuWidth;
                                      if (left + menuWidth > window.innerWidth) {
                                        left = window.innerWidth - menuWidth - 20;
                                      }
                                      const position = {
                                        top: rect.bottom + 5,
                                        left: Math.max(20, left)
                                      };
                                      setDropdownPosition(position);
                                      toggleDropdown(room.id);
                                    }}
                                  >
                                    <MoreHorizontal className="button-icon" />
                                    <span>More</span>
                                  </button>
                                </div>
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

            {activeView === 'games' && (
              <div>
                <h1 className="page-title">All Games</h1>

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
                              <div className="game-name" title={room.title}>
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
                                <button className="action-button preview" title="Preview Game">
                                  <Eye className="button-icon" />
                                  <span>Preview</span>
                                </button>
                                <button className="action-button edit" title="Edit Game" onClick={()=>{
                                  setEditingRoom(room);
                                  setActiveView('edit');
                                }}>
                                  <Edit2 className="button-icon" />
                                  <span>Edit</span>
                                </button>
                                <div className="dropdown-container">
                                  <button 
                                    className="action-button more" 
                                    title="More actions"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const menuWidth = 140;
                                      let left = rect.right - menuWidth;
                                      if (left + menuWidth > window.innerWidth) {
                                        left = window.innerWidth - menuWidth - 20;
                                      }
                                      const position = {
                                        top: rect.bottom + 5,
                                        left: Math.max(20, left)
                                      };
                                      setDropdownPosition(position);
                                      toggleDropdown(room.id);
                                    }}
                                  >
                                    <MoreHorizontal className="button-icon" />
                                    <span>More</span>
                                  </button>
                                </div>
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
                setActiveView('active-games');
                setEditingRoom(null);
            }}
            onSave={(updatedRoom) => {
              setRooms(rs => rs.map(r =>
              r.id === updatedRoom.id ? updatedRoom : r
            ));
                setSuccessMessage(`Game "${truncateTitle(updatedRoom.title)}" updated successfully!`);
                setShowSuccessModal(true);
                setActiveView('active-games');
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
      

      {openDropdown && createPortal(
        <>
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999998,
              background: 'rgba(0,0,0,0.1)'
            }}
            onClick={() => setOpenDropdown(null)}
          />
          <div 
            style={{
              position: 'fixed',
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
              minWidth: '140px',
              zIndex: 99999999,
              overflow: 'hidden'
            }}
          >
            <button 
              onClick={() => {
                const room = rooms.find(r => r.id === openDropdown);
                if (room) handleDropdownAction('results', room);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                width: '100%',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#374151',
                textAlign: 'left'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <BarChart style={{width: '14px', height: '14px'}} />
              Results
            </button>
            <button 
              onClick={() => {
                const room = rooms.find(r => r.id === openDropdown);
                if (room) handleDropdownAction('share', room);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                width: '100%',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#374151',
                textAlign: 'left'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Share2 style={{width: '14px', height: '14px'}} />
              Share
            </button>
            <button 
              onClick={() => {
                const room = rooms.find(r => r.id === openDropdown);
                if (room) handleDropdownAction('delete', room);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                width: '100%',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#dc2626',
                textAlign: 'left'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef2f2'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Trash2 style={{width: '14px', height: '14px'}} />
              Delete
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
};

export default Dashboard;