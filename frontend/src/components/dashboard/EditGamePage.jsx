// src/components/dashboard/EditGamePage.jsx
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import styled from 'styled-components';
import api from '../../utils/api';

export default function EditGamePage({ room, onBack, onSave }) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    level: '',
    timeLimit: '',
    description: '',
  });
  const [backgroundSrc, setBackgroundSrc] = useState(null);

  useEffect(() => {
    if (room) {
      setFormData({
        title: room.title,
        category: room.category,
        level: room.level,
        timeLimit: room.timeLimit || '',
        description: room.description || '',
      });
      if (room.backgroundUrl) {
        setBackgroundSrc(room.backgroundUrl);
      }
    }
  }, [room]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBackgroundUpload = e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBackgroundSrc(url);
    // TODO: upload to backend if needed
  };

  const handleSave = async () => {
    const { title, category, level, timeLimit, description } = formData;
    if (!title || !category || !level || !timeLimit || !description) {
      alert('Please fill in all fields');
      return;
    }
    try {
      const updated = await api.updateRoom(room.id, {
        name: title,
        description,
        is_active: room.isActive,
        category,
        level,
        background_url: backgroundSrc,
        time_limit: timeLimit,
      });
      onSave({
        id: updated.id.toString(),
        title: updated.name,
        category: updated.category,
        level: updated.level,
        status: updated.is_active ? 'Active' : 'Closed',
        isActive: updated.is_active,
        created: updated.created_at?.slice(0, 10) || room.created,
        timeLimit,
        description,
        backgroundUrl: backgroundSrc,
      });
    } catch (err) {
      alert(`Update failed: ${err.message}`);
    }
  };

  return (
    <Container>
      <PageHeader>
        <BackButton onClick={onBack}>
          <ArrowLeft size={20} /> Back to List
        </BackButton>
        <PageTitle>Edit Room</PageTitle>
      </PageHeader>

      {/* Game Information */}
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
              value={formData.timeLimit}
              onChange={e => handleInputChange('timeLimit', e.target.value)}
            />
          </FormGroup>
        </FormGrid>
      </FormSection>

      {/* Background & Puzzle Buttons */}
      <BackgroundSection>
        <ButtonGroup>
          <PuzzleButton disabled>1</PuzzleButton>
          <PuzzleButton disabled>2</PuzzleButton>
          <PuzzleButton disabled>3</PuzzleButton>
        </ButtonGroup>
        <UploadContainer>
          <FormLabel>Upload Background</FormLabel>
          <FormInput
            type="file"
            accept="image/*"
            onChange={handleBackgroundUpload}
          />
          {backgroundSrc && <PreviewImage src={backgroundSrc} alt="Background Preview" />}
        </UploadContainer>
      </BackgroundSection>

      {/* Game Description */}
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

      {/* Actions */}
      <FormButtonContainer>
        <PrimaryButton onClick={handleSave}>
          <Save size={20} /> Save
        </PrimaryButton>
        <SecondaryButton onClick={onBack}>Cancel</SecondaryButton>
      </FormButtonContainer>
    </Container>
  );
}

// — styled-components —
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
  &:hover { background-color: #d5dbdb; transform: translateY(-1px); }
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
  &:focus { border-color: #3498db; box-shadow: 0 0 0 3px rgba(50,150,215,0.3); }
`;
const FormSelect = styled.select`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  cursor: pointer;
  &:focus { border-color: #3498db; box-shadow: 0 0 0 3px rgba(50,150,215,0.3); }
`;
const FormTextarea = styled.textarea`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
  outline: none;
  &:focus { border-color: #3498db; box-shadow: 0 0 0 3px rgba(50,150,215,0.3); }
`;
const FormButtonContainer = styled.div`
  display: flex;
  gap: 15px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid #ecf0f1;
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
  cursor: pointer;
  &:hover { background-color: #2980b9; }
`;
const SecondaryButton = styled.button`
  padding: 12px 24px;
  background-color: #ecf0f1;
  color: #2c3e50;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  &:hover { background-color: #d5dbdb; }
`;
const BackgroundSection = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 30px;
`;
const ButtonGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
const PuzzleButton = styled.button`
  width: 40px;
  height: 40px;
  border: 2px dashed #bdc3c7;
  background: transparent;
  border-radius: 8px;
  cursor: not-allowed;
`;
const UploadContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 2px dashed #bdc3c7;
  border-radius: 8px;
  padding: 20px;
`;
const PreviewImage = styled.img`
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
`;
