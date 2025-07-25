import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Settings } from 'lucide-react';
import styled from 'styled-components';
import api from '../../utils/api';

const Container = styled.div`
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

const PageHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const PageTitle = styled.h1`
  font-size: 28px;
  font-weight: 700;
  color: #2c3e50;
  margin: 0;
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background-color: #ecf0f1;
  border: none;
  border-radius: 8px;
  color: #2c3e50;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s ease;
  &:hover {
    background-color: #d5dbdb;
    transform: translateY(-1px);
  }
`;

const FormSection = styled.div`
  margin-bottom: 30px;
`;

const SectionTitle = styled.h3`
  color: #2c3e50;
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 2px solid #ecf0f1;
`;

const FormGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const FormLabel = styled.label`
  color: #2c3e50;
  font-size: 14px;
  font-weight: 600;
`;

const FormInput = styled.input`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50,150,215,0.3);
  }
`;

const FormSelect = styled.select`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  cursor: pointer;
  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50,150,215,0.3);
  }
`;

const FormTextarea = styled.textarea`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
  outline: none;
  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50,150,215,0.3);
  }
`;

const FormButtonContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-top: 20px;
  border-top: 1px solid #ecf0f1;
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 15px;
  justify-content: flex-end;
`;

const ButtonDescription = styled.div`
  background: #f8f9fa;
  padding: 16px;
  border-radius: 8px;
  border-left: 4px solid #3498db;
  margin-bottom: 16px;
`;

const DescriptionTitle = styled.h4`
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 16px;
  font-weight: 600;
`;

const DescriptionText = styled.p`
  margin: 0;
  color: #5d6d7e;
  font-size: 14px;
  line-height: 1.5;
`;

const PrimaryButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background-color: #2980b9;
  }
`;

const SecondaryButton = styled.button`
  padding: 12px 24px;
  background-color: #ecf0f1;
  color: #2c3e50;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background-color: #d5dbdb;
  }
`;

const SceneEditorButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background-color: #9b59b6;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background-color: #8e44ad;
  }
`;

export default function EditGamePage({ room, onBack, onSave }) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    level: '',
    time_limit: '',
    description: '',
  });

  useEffect(() => {
    if (room) {
      const rawTime = room.time_limit ?? null;
      setFormData({
        title: room.title,
        category: room.category,
        level: room.level,
        time_limit: rawTime != null ? rawTime.toString() : '',
        description: room.description ?? '', 
      });
    }
  }, [room]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    const { title, category, level, time_limit, description } = formData;
    if (!title || !category || !level || !time_limit || !description) {
      alert('Please fill in all fields');
      return;
    }
    try {
      const updated = await api.updateRoom(room.id, {
        name: title,
        description: description,
        time_limit: parseInt(time_limit, 10),
        is_active: room.is_active,
        category: category,
        level: level,
        is_active: true
      });
      onSave({
        id: updated.id.toString(),
        title: updated.name,
        category: updated.category,
        level: updated.level,
        status: updated.is_active ? 'Active' : 'Closed',
        is_active: updated.is_active,
        created: updated.created_at?.slice(0, 10) || room.created,
        time_limit: updated.time_limit, 
        description: updated.description
      });
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    }
  };

  const handleOpenSceneEditor = () => {
    const { title, category, level, time_limit, description } = formData;
    
    // Create game editor data with current form values
    const gameEditorData = {
      title: title,
      description: description,
      category: category,
      level: level,
      time_limit: parseInt(time_limit) || 30,
      roomId: room.id,
      isEdit: true,
      timestamp: Date.now()
    };
    
    localStorage.setItem('editingGameData', JSON.stringify(gameEditorData));
    
    // Open game editor in new tab
    const editorUrl = `/game-editor?edit=${room.id}&data=${encodeURIComponent(JSON.stringify(gameEditorData))}`;
    const editorWindow = window.open(editorUrl, '_blank', 'width=1400,height=900,scrollbars=yes,resizable=yes');
    
    // Listen for completion message from the editor window
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'GAME_UPDATED' && event.data.success) {
        // Handle successful game update from scene editor
        const updatedGame = event.data.gameData;
        onSave({
          id: updatedGame.id.toString(),
          title: updatedGame.name,
          category: gameEditorData.category,
          level: gameEditorData.level,
          status: updatedGame.is_active ? 'Active' : 'Closed',
          is_active: updatedGame.is_active,
          created: updatedGame.created_at?.slice(0, 10) || room.created,
          time_limit: gameEditorData.time_limit,
          description: gameEditorData.description,
        });
        
        // Clean up localStorage
        localStorage.removeItem('editingGameData');
        
        // Remove event listener
        window.removeEventListener('message', handleMessage);
      } else if (event.data.type === 'GAME_EDITOR_CLOSED') {
        // Editor was closed without completing
        localStorage.removeItem('editingGameData');
        window.removeEventListener('message', handleMessage);
      }
    };
    
    window.addEventListener('message', handleMessage);
    
    // Check if the editor window was closed manually
    const checkClosed = setInterval(() => {
      if (editorWindow.closed) {
        clearInterval(checkClosed);
        localStorage.removeItem('editingGameData');
        window.removeEventListener('message', handleMessage);
      }
    }, 1000);
  };

  return (
    <Container>
      <PageHeader>
        <BackButton onClick={onBack}>
          <ArrowLeft size={20} /> Back to List
        </BackButton>
        <PageTitle>Edit Room</PageTitle>
      </PageHeader>

      <FormSection>
        <SectionTitle>Game Information</SectionTitle>
        <FormGrid>
          <FormGroup>
            <FormLabel>Game Title</FormLabel>
            <FormInput
              value={formData.title}
              onChange={e => handleInputChange('title', e.target.value)}
            />
          </FormGroup>
          <FormGroup>
            <FormLabel>Category</FormLabel>
            <FormSelect
              value={formData.category}
              onChange={e => handleInputChange('category', e.target.value)}
            >
              <option value="">Select category</option>
              <option value="chemistry">Chemistry</option>
              <option value="statistics">Statistics</option>
            </FormSelect>
          </FormGroup>
          <FormGroup>
            <FormLabel>Difficulty Level</FormLabel>
            <FormSelect
              value={formData.level}
              onChange={e => handleInputChange('level', e.target.value)}
            >
              <option value="">Select level</option>
              <option value="Easy">⭐ Easy</option>
              <option value="Medium">⭐⭐ Medium</option>
              <option value="Hard">⭐⭐⭐ Hard</option>
            </FormSelect>
          </FormGroup>
          <FormGroup>
            <FormLabel>Time Limit (minutes)</FormLabel>
            <FormInput
              type="number"
              value={formData.time_limit}
              onChange={e => handleInputChange('time_limit', e.target.value)}
            />
          </FormGroup>
        </FormGrid>
      </FormSection>

      <FormSection>
        <SectionTitle>Game Description</SectionTitle>
        <FormGroup>
          <FormLabel>Description</FormLabel>
          <FormTextarea
            rows={4}
            value={formData.description}
            onChange={e => handleInputChange('description', e.target.value)}
          />
        </FormGroup>
      </FormSection>

      <FormButtonContainer>
        <ButtonDescription>
          <DescriptionTitle>Editing Options</DescriptionTitle>
          <DescriptionText>
            <strong>Edit Scenes & Hotspots:</strong> Open the full game editor to modify backgrounds, hotspots, puzzles, and clues in a new tab.
            <br />
            <strong>Save Info Only:</strong> Save only the basic game information (title, category, description, etc.) without modifying scenes.
          </DescriptionText>
        </ButtonDescription>
        
        <ButtonRow>
          <SceneEditorButton onClick={handleOpenSceneEditor}>
            <Settings size={20} /> Edit Scenes & Hotspots
          </SceneEditorButton>
          <PrimaryButton onClick={handleSave}>
            <Save size={20} /> Save Info Only
          </PrimaryButton>
          <SecondaryButton onClick={onBack}>Cancel</SecondaryButton>
        </ButtonRow>
      </FormButtonContainer>
    </Container>
  );
}
