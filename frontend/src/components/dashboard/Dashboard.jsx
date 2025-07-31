import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Home,
  BarChart3,
  Plus,
  Settings,
  LogOut,
  Eye,
  Share2,
  ToggleLeft,
  ToggleRight,
  Edit2,
  Trash2,
  MoreHorizontal,
  Users,
  Key,
  Loader2,
  AlertCircle,
  Play,
  BarChart,
  Save
} from 'lucide-react';
import './Dashboard.css';
import Avatar from 'boring-avatars';

import GameTemplateSelector from './GameTemplateSelector';
import CreateGame from './GameCreatePage';
import EditGamePage from './EditGamePage';
import GameSummary from './GameSummary';
import AchievementPanel from './AchievementPanel';
import ConfirmModal from '../modals/ConfirmModal';
import SuccessModal from '../modals/SuccessModal';
import PinModal from '../modals/PinModal';
import SettingPage from './SettingPage';
import api from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';

const avatarColors = ['#92A1C6', '#146A7C', '#F0AB3D', '#C271B4', '#C20D90'];

const Dashboard = ({ setCurrentView }) => {
  const { logout, user, avatarUrl, avatarSeed, refreshUserProfile } = useAuth();

  // Debug logging
  console.log('🔍 [DEBUG] Dashboard render - user:', {
    email: user?.email,
    name: user?.name,
    level: user?.level,
    total_score: user?.total_score
  });

  // Utility function to truncate long game titles for display
  const truncateTitle = (title, maxLength = 30) => {
    return title.length > maxLength
      ? title.substring(0, maxLength) + '...'
      : title;
  };
  // Main view state management
  const [activeView, setActiveView] = useState('active-games');
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  // Room/game data management
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states for game deletion
  const [gameToDelete, setGameToDelete] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [editingRoom, setEditingRoom] = useState(null);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [viewingSummary, setViewingSummary] = useState(null);

  // Join Games form states for student access
  const [joinForm, setJoinForm] = useState({
    studentName: '',
    roomCode: ''
  });
  const [joinErrors, setJoinErrors] = useState({});
  const [isJoining, setIsJoining] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 300, left: 500 });

  // PIN modal states
  const [showPinModal, setShowPinModal] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [pinRoom, setPinRoom] = useState(null);
  const [isGeneratingPin, setIsGeneratingPin] = useState(false);
  // Fetch all rooms/games from the API
  const loadRooms = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.fetchRooms();
      // Transform API data to match component state structure
      setRooms(data.map(r => ({
        id: r.id.toString(),
        title: r.name,
        category: r.category || 'N/A',
        level: r.level || 'Easy',
        status: r.is_active ? 'Active' : 'Closed',
        time_limit: r.time_limit,
        description: r.description,
        isActive: r.is_active,
        created: r.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10)
      })));
    } catch {
      setError('Failed to load games');
    } finally {
      setIsLoading(false);
    }
  };

  // Load rooms on component mount
  useEffect(() => {
    loadRooms();
  }, []);

  // Add effect to refresh user data when window gets focus (user returns from game)
  useEffect(() => {
    const handleWindowFocus = async () => {
      console.log('🔄 [DEBUG] Window focused, refreshing user profile...');
      try {
        await refreshUserProfile();
        console.log('✅ [DEBUG] User profile refreshed on window focus');
      } catch (error) {
        console.error('❌ [DEBUG] Failed to refresh user profile on focus:', error);
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [refreshUserProfile]);




  // Retry loading rooms after an error
  const handleRetry = () => {
    loadRooms();
  };

  // Toggle room active/inactive status
  const toggleRoomActive = async (roomId) => {
    try {
      const room = rooms.find(r => r.id === roomId);
      const newStatus = !room.isActive;

      // Update the room status via API (currently commented out)
      // await api.updateRoomStatus(roomId, newStatus);

      // Update local state to reflect the change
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

  // Handle user logout
  const handleLogout = () => {
    logout();
    window.location.reload();
  };

  // Handle template selection for creating new games
  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    setActiveView('create-form');
  };

  // Handle new game creation - open hotspot configuration in new tab
  const handleCreateGame = (gameData) => {
    // Store the game data temporarily in localStorage for the new tab
    const gameEditorData = {
      ...gameData,
      time_limit: gameData.time_limit,
      timestamp: Date.now()
    };

    localStorage.setItem('pendingGameData', JSON.stringify(gameEditorData));

    // Open game editor in new tab
    const editorUrl = `/game-editor?data=${encodeURIComponent(JSON.stringify(gameEditorData))}`;
    const editorWindow = window.open(editorUrl, '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');

    // Listen for completion message from the editor window
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return;

      if (event.data.type === 'GAME_CREATED' && event.data.success) {
        // Handle successful game creation
        const createdGame = event.data.gameData;
        setRooms(prev => [
          ...prev,
          {
            id: createdGame.id.toString(),
            title: createdGame.name,
            category: gameData.category,
            level: gameData.level,
            status: createdGame.is_active ? 'Active' : 'Closed',
            isActive: createdGame.is_active,
            created: new Date().toISOString().slice(0, 10),
            time_limit: createdGame.time_limit,
            description: createdGame.description
          }
        ]);

        setSelectedTemplate(null);
        setActiveView('active-games');
        setSuccessMessage(`Game "${truncateTitle(createdGame.name)}" created successfully!`);
        setShowSuccessModal(true);

        // Clean up localStorage
        localStorage.removeItem('pendingGameData');

        // Remove event listener
        window.removeEventListener('message', handleMessage);
      } else if (event.data.type === 'GAME_EDITOR_CLOSED') {
        // Editor was closed without completing
        localStorage.removeItem('pendingGameData');
        window.removeEventListener('message', handleMessage);
      }
    };

    window.addEventListener('message', handleMessage);

    // Check if the editor window was closed manually
    const checkClosed = setInterval(() => {
      if (editorWindow.closed) {
        clearInterval(checkClosed);
        localStorage.removeItem('pendingGameData');
        window.removeEventListener('message', handleMessage);
      }
    }, 1000);

    // Show a message to the user
    setSuccessMessage('Game editor opened in new tab. Configure your game there and return here when done.');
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

  // generate template payload
  function getTemplatePayload(gameData) {
    if (!gameData) {
      console.error("No game data provided for template generation.");
      return null;
    }

    return {
      room_id: gameData.room_id,
      name: gameData.room_name,
      description: gameData.description,
      category: gameData.category,
      level: gameData.level,
      time_limit: gameData.time_limit,

      backgrounds: (gameData.scenes || []).map(scene => ({
        image_path: scene.image_path,
        scene_name: scene.scene,
        hotspots: (scene.hotspots || []).map(hs => {
          const puzzle = hs.puzzle_id
            ? (gameData.puzzles || []).find(p => p.id === hs.puzzle_id)
            : null;

          return {
            x: hs.x,
            y: hs.y,
            width: hs.width,
            height: hs.height,
            type: hs.type,
            tooltip: hs.tooltip || null,
            target_room_id: hs.target_room_id || null,
            escape_message: hs.escape_message || null,
            required_puzzles: hs.required_puzzles || null,

            puzzle: puzzle
              ? {
                type: puzzle.type,
                question: puzzle.question,
                options: puzzle.options ? puzzle.options.map(o => o.text) : null,
                answer: puzzle.answer,
                image_path: puzzle.image_path
              }
              : null,

            clue: hs.clue_id
              ? (gameData.clues || []).find(c => c.id === hs.clue_id) || null
              : null,

            interaction: hs.interaction_id
              ? (gameData.interactions || []).find(i => i.id === hs.interaction_id) || null
              : null
          };
        })
      }))
    };
  }

  // save gameData to templates
  const handleSaveToTemplates = async (roomId) => {
    const parsedId = parseInt(roomId, 10);

    try {
      const gameData = await api.get(`/room/${parsedId}/game-data`);
      const payload = getTemplatePayload(gameData);

      const response = await api.saveAsTemplate(payload);
      console.log("Template saved:", response.data);

      setSuccessMessage(
        `Game "${truncateTitle(gameData.room_name || "Untitled")}" has been saved as a template successfully!`
      );
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Failed to save template:", error);
      setError(error.message || "Failed to save template. Please try again later.");
    }
  };

  // Toggle dropdown menu for room actions
  const toggleDropdown = (roomId) => {
    setOpenDropdown(openDropdown === roomId ? null : roomId);
  };

  // Handle dropdown menu actions (results, share, delete)
  const handleDropdownAction = (action, room) => {
    setOpenDropdown(null);

    switch (action) {
      case 'results':
        // Handle results action - show game summary
        setViewingSummary(room);
        setActiveView('summary');
        break;
      case 'share':
        // Handle share action - open PIN modal
        setPinRoom(room);
        setCurrentPin('');
        setShowPinModal(true);
        break;
      case 'delete':
        handleDelete(room);
        break;
      case 'add_to_templates':
        handleSaveToTemplates(room.id);
        break;
      default:
        break;
    }
  };

  // Generate PIN for room (real API implementation)
  const handleGeneratePin = async () => {
    if (!pinRoom) return;

    setIsGeneratingPin(true);

    try {
      // Call the real API to generate share code
      console.log('Generating PIN for room:', pinRoom.id);
      console.log('Current token:', localStorage.getItem('token') ? 'Token exists' : 'No token');

      // Test authentication first
      try {
        const profileTest = await api.getUserProfile();
        console.log('Authentication test successful:', profileTest);
      } catch (authError) {
        console.error('Authentication test failed:', authError);
        throw new Error('Authentication failed. Please log in again.');
      }

      const response = await api.generateShareCode(pinRoom.id);
      console.log('Generated share code response:', response);

      // Check if response has the expected structure
      if (response && response.room_code) {
        setCurrentPin(response.room_code);
      } else {
        console.error('Unexpected response format:', response);
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Failed to generate PIN:', error);
      console.error('Error details:', error.response || error.message);

      // More specific error message
      if (error.response && error.response.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (error.response && error.response.status === 403) {
        setError('You do not have permission to generate PIN for this room.');
      } else if (error.response && error.response.status === 404) {
        setError('Room not found.');
      } else {
        setError(`Failed to generate PIN: ${error.message || 'Unknown error'}`);
      }
    } finally {
      setIsGeneratingPin(false);
    }
  };

  const handleClosePinModal = () => {
    setShowPinModal(false);
    setCurrentPin('');
    setPinRoom(null);
    setIsGeneratingPin(false);
  };

  // Validate Join Games form input
  const validateJoinForm = () => {
    const errors = {};

    // Validate student name
    if (!joinForm.studentName.trim()) {
      errors.studentName = 'Student name is required';
    }

    // Validate room code format and length
    if (!joinForm.roomCode.trim()) {
      errors.roomCode = 'Room code is required';
    } else if (joinForm.roomCode.length !== 4) {
      errors.roomCode = 'Room code must be exactly 4 characters';
    } else if (!/^[A-Z0-9]{4}$/.test(joinForm.roomCode)) {
      errors.roomCode = 'Room code must contain only letters and numbers';
    }

    setJoinErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle input changes in Join Games form
  const handleJoinInputChange = (field, value) => {
    let processedValue = value;

    if (field === 'roomCode') {
      // Auto uppercase and filter to only letters/numbers, max 4 characters
      processedValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    }

    setJoinForm(prev => ({
      ...prev,
      [field]: processedValue
    }));

    // Clear error when user starts typing
    if (joinErrors[field]) {
      setJoinErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();

    if (!validateJoinForm()) {
      return;
    }

    setIsJoining(true);

    try {
      // Validate PIN with real API
      const validationResponse = await api.validateRoomCode(joinForm.roomCode);
      console.log('Room validation response:', validationResponse);

      if (!validationResponse.valid) {
        throw new Error('Invalid room code');
      }

      // Use the actual room ID from the validation response
      const roomId = validationResponse.room.id;
      const gameUrl = `/game?room=${roomId}&name=${encodeURIComponent(joinForm.studentName)}`;
      window.open(gameUrl, '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');

      setSuccessMessage(`Game opened in new window for room ${joinForm.roomCode}!`);
      setShowSuccessModal(true);

      // Reset form
      setJoinForm({ studentName: '', roomCode: '' });

    } catch (error) {
      console.error('Join game error:', error);
      setJoinErrors({ submit: 'Invalid PIN or room not available. Please try again.' });
    } finally {
      setIsJoining(false);
    }
  };

  const handleKeyPress = (e, field) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (field === 'studentName' && joinForm.studentName.trim()) {
        // Focus room code input
        document.querySelector('.room-code-input')?.focus();
      } else if (field === 'roomCode' && joinForm.roomCode.trim()) {
        // Submit form
        handleJoinSubmit(e);
      }
    }
  };

  // Handle game preview
  const handlePreviewGame = (room) => {
    // Open the game in preview mode with the actual room ID
    const previewUrl = `/game?room=${room.id}&name=Preview%20Player&preview=true`;
    window.open(previewUrl, '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');

    setSuccessMessage(`Preview opened for "${truncateTitle(room.title)}"!`);
    setShowSuccessModal(true);
  };

  // Handle game editing - show edit form first
  const handleEditGame = (room) => {
    setEditingRoom(room);
    setActiveView('edit');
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
          {/* Left sidebar with user info and navigation */}
          <div className="sidebar">
            {/* User profile section */}
            <div className="user-info">
              <div
                className="user-avatar"
                style={{ cursor: 'pointer', overflow: 'hidden', borderRadius: '50%' }}
                onClick={() => setActiveView('settings')}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="User avatar"
                    style={{ width: '80px', height: '80px', objectFit: 'cover' }}
                  />
                ) : (
                  <Avatar
                    size={80}
                    name={avatarSeed}
                    variant='beam'
                    colors={avatarColors}
                  />
                )}
              </div>
              <h3
                className="user-name"
                style={{ cursor: 'pointer' }}
                onClick={() => setActiveView('settings')}
              >
                {user?.name || 'Loading...'}
              </h3>
              <p 
                className="user-level clickable-level" 
                onClick={async () => {
                  console.log('🔄 [DEBUG] Level clicked, refreshing user data...');
                  try {
                    await refreshUserProfile();
                    console.log('✅ [DEBUG] User profile refreshed before showing achievements');
                  } catch (error) {
                    console.error('❌ [DEBUG] Failed to refresh profile:', error);
                  }
                  setActiveView('achievements');
                }}
                title="Click to view achievements and progress"
              >
                LV {user?.level || 1}
              </p>
            </div>

            {/* Navigation menu */}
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

                {(isLoading || error || rooms.filter(room => room.isActive).length > 0) && (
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
                                  <button
                                    className="action-button preview"
                                    title="Preview Game"
                                    onClick={() => handlePreviewGame(room)}
                                  >
                                    <Eye className="button-icon" />
                                    <span>Preview</span>
                                  </button>
                                  <button
                                    className="action-button edit"
                                    title="Edit Game"
                                    onClick={() => handleEditGame(room)}
                                  >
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
                )}
              </div>
            )}

            {activeView === 'games' && (
              <div>
                <h1 className="page-title">All Games</h1>
                <p className="page-subtitle">Manage all your escape room games in one place</p>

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

                {(isLoading || error || rooms.length > 0) && (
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
                                  <button
                                    className="action-button preview"
                                    title="Preview Game"
                                    onClick={() => handlePreviewGame(room)}
                                  >
                                    <Eye className="button-icon" />
                                    <span>Preview</span>
                                  </button>
                                  <button
                                    className="action-button edit"
                                    title="Edit Game"
                                    onClick={() => handleEditGame(room)}
                                  >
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
                )}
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


            {activeView === 'join-games' && (
              <div>
                <h1 className="page-title">Join Games</h1>
                <p className="page-subtitle">Enter your name and PIN code to join an escape room game</p>

                <div className="games-table-container">
                  <form onSubmit={handleJoinSubmit} className="join-form-section">
                    <div className="join-form-grid">
                      <div className="form-field">
                        <label className="field-label">
                          <Users size={18} />
                          Student Name
                        </label>
                        <div className="input-wrapper">
                          <input
                            type="text"
                            placeholder="Enter student name"
                            className={`field-input ${joinErrors.studentName ? 'error' : ''}`}
                            value={joinForm.studentName}
                            onChange={(e) => handleJoinInputChange('studentName', e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, 'studentName')}
                            disabled={isJoining}
                          />
                          {joinErrors.studentName && (
                            <div className="error-message">
                              <AlertCircle size={14} />
                              {joinErrors.studentName}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="form-field">
                        <label className="field-label">
                          <Key size={18} />
                          4-Digit PIN
                        </label>
                        <div className="input-wrapper">
                          <input
                            type="text"
                            placeholder="••••"
                            className={`field-input room-code-input ${joinErrors.roomCode ? 'error' : ''}`}
                            value={joinForm.roomCode}
                            onChange={(e) => handleJoinInputChange('roomCode', e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, 'roomCode')}
                            maxLength={4}
                            disabled={isJoining}
                          />
                          {joinErrors.roomCode && (
                            <div className="error-message">
                              <AlertCircle size={14} />
                              {joinErrors.roomCode}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="form-submit">
                        <button
                          type="submit"
                          className="join-game-btn"
                          disabled={isJoining || !joinForm.studentName.trim() || !joinForm.roomCode.trim()}
                        >
                          {isJoining ? (
                            <>
                              <Loader2 size={18} className="spinning" />
                              Joining Game...
                            </>
                          ) : (
                            <>
                              <Play size={18} />
                              Join Game
                            </>
                          )}
                        </button>

                        {joinErrors.submit && (
                          <div className="error-message submit-error">
                            <AlertCircle size={14} />
                            {joinErrors.submit}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{
                      background: '#f7fafc',
                      borderRadius: '12px',
                      padding: '20px',
                      marginTop: '24px',
                      borderLeft: '4px solid #667eea'
                    }}>
                      <h3 style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#2d3748',
                        margin: '0 0 12px 0'
                      }}>
                        How to Join:
                      </h3>
                      <ol style={{
                        margin: '0',
                        paddingLeft: '20px',
                        color: '#4a5568'
                      }}>
                        <li style={{ marginBottom: '6px', fontSize: '14px', lineHeight: '1.4' }}>
                          Enter your name as you'd like it displayed in the game
                        </li>
                        <li style={{ marginBottom: '6px', fontSize: '14px', lineHeight: '1.4' }}>
                          Ask your educator for the 4-digit PIN code
                        </li>
                        <li style={{ marginBottom: '6px', fontSize: '14px', lineHeight: '1.4' }}>
                          Click "Join Game" to enter the escape room
                        </li>
                      </ol>
                    </div>
                  </form>
                </div>
              </div>
            )}



            {activeView === 'summary' && (
              <GameSummary 
                room={viewingSummary}
                onBack={() => {
                  setActiveView('active-games');
                  setViewingSummary(null);
                }}
              />
            )}

            {activeView === 'achievements' && (
              <div className="achievements-view">
                <div className="achievements-header">
                  <button 
                    className="back-button"
                    onClick={() => setActiveView('active-games')}
                  >
                    ← Back to Dashboard
                  </button>
                  <h1 className="achievements-title">Achievements & Progress</h1>
                </div>
                <AchievementPanel user={user} />
              </div>
            )}

            {activeView === 'settings' && (
              <SettingPage setCurrentView={setCurrentView} />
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
      <PinModal
        show={showPinModal}
        onHide={handleClosePinModal}
        roomTitle={pinRoom?.title}
        pin={currentPin}
        onGeneratePin={handleGeneratePin}
        isGenerating={isGeneratingPin}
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
              <BarChart style={{ width: '14px', height: '14px' }} />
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
              <Share2 style={{ width: '14px', height: '14px' }} />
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
              <Trash2 style={{ width: '14px', height: '14px' }} />
              Delete
            </button>
            <button
              onClick={() => {
                const room = rooms.find(r => r.id === openDropdown);
                if (room) handleDropdownAction('add_to_templates', room);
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
              <Save style={{ width: '14px', height: '14px' }} />
              Add to templates
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
};

export default Dashboard;