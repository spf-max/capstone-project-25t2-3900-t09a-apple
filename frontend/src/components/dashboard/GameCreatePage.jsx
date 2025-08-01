import { useState, useEffect } from 'react';
import { ArrowLeft, Save, CloudDownload } from 'lucide-react';
import styled from 'styled-components';
import { ToastContainer, toast } from 'react-toastify';
import AssetLibraryModal from '../library/AssetLibraryModal';

const Container = styled.div``;

const TitleContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 30px;
`;

const BackToGamesButton = styled.button`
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
    color: #1e2d3d;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const EditorTitle = styled.h1`
  color: #2c3e50;
  font-size: 28px;
  font-weight: 700;
  margin: 0;
`;

const CreateGameContainer = styled.div`
  background-color: #f8f9fa;
  border-radius: 12px;
  padding: 30px;
`;

const CreateGameForm = styled.div`
  background-color: #ffffff;
  border-radius: 8px;
  padding: 30px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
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
  transition: border-color 0.2s ease;
  outline: none;

  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50, 150, 215, 0.3);
  }

  &:hover {
    border-color: #bdc3c7;
  }
`;

const FormSelect = styled.select`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  background-color: #ffffff;
  cursor: pointer;
  outline: none;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50, 150, 215, 0.3);
  }

  &:hover {
    border-color: #bdc3c7;
  }
`;

const FormTextarea = styled.textarea`
  padding: 12px 16px;
  border: 2px solid #ecf0f1;
  border-radius: 8px;
  font-size: 14px;
  resize: vertical;
  font-family: inherit;
  outline: none;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(50, 150, 215, 0.3);
  }

  &:hover {
    border-color: #bdc3c7;
  }
`;

const FormButtonContainer = styled.div`
  display: flex;
  gap: 15px;
  justify-content: flex-end;
  padding-top: 20px;
  border-top: 1px solid #ecf0f1;
`;

const SaveButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #3498db;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background-color: #2980b9;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(50, 150, 215, 0.3);
  }
`;

const LoadButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #f0f8ff;
  color: #007bff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background-color: #BADAF0;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(50, 150, 215, 0.3);
  }  
`

const CancelButton = styled.button`
  padding: 12px 24px;
  background-color: #ecf0f1;
  color: #2c3e50;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background-color: #d5dbdb;
    color: #1e2d3d;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const CreateGame = ({ onBack, onSave, selectedTemplate = null }) => {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    level: '',
    time_limit: '',
    description: '',
    expected_participants: '25',
  });

  const [showTemplateModal, setShowTemplateModal] = useState(false);
  
  useEffect(() => {
    if (selectedTemplate && selectedTemplate.preset) {
      setFormData(prev => ({
        ...prev,
        ...selectedTemplate.preset
      }));
    }
  }, [selectedTemplate]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = () => {
    if (!formData.title || !formData.category || !formData.level ||
      !formData.time_limit || !formData.description || !formData.expected_participants) {
        toast.error('Please fill in all fields');
      return;
    }

    // Pass the form data to parent component for hotspot configuration
    const gameData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      level: formData.level,
      time_limit: parseInt(formData.time_limit),
      expected_participants: parseInt(formData.expected_participants),
      template: selectedTemplate ? selectedTemplate.id : 'custom'
    };
    onSave && onSave(gameData);
  };

  const handleSaveRoomDetails = () => {
    if (!formData.title || !formData.category || !formData.level ||
      !formData.time_limit || !formData.description) {
      toast.error("Please complete all fields before loading a game template.");
      return;
    }

    const gameDate = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      level: formData.level,
      time_limit: parseInt(formData.time_limit),
    }

    setFormData(gameDate);
    setShowTemplateModal(true);
  };

  const handleLoadTemplate = ({ gameData, template }) => {
    if (onSave) {
      onSave({ ...gameData, templateId: template.id });
    }
  };

  return (
    <Container>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
        style={{
          zIndex: 10000,
        }}
      />
      <TitleContainer>
        <BackToGamesButton onClick={onBack}>
          <ArrowLeft size={20} />
          Back to Games
        </BackToGamesButton>
        <EditorTitle>Create New Game</EditorTitle>
      </TitleContainer>

      <CreateGameContainer>
        <CreateGameForm>
          <FormSection>
            <SectionTitle>Game Information</SectionTitle>
            <FormGrid>
              <FormGroup>
                <FormLabel>Game Title</FormLabel>
                <FormInput
                  type="text"
                  placeholder="Enter game title"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                />
              </FormGroup>
              <FormGroup>
                <FormLabel>Category</FormLabel>
                <FormSelect
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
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
                  onChange={(e) => handleInputChange('level', e.target.value)}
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
                  placeholder="30"
                  value={formData.time_limit}
                  onChange={(e) => handleInputChange('time_limit', e.target.value)}
                  min="0"
                />
              </FormGroup>
              <FormGroup>
                <FormLabel>Expected Participants</FormLabel>
                <FormInput
                  type="number"
                  placeholder="25"
                  min="1"
                  max="100"
                  value={formData.expected_participants}
                  onChange={(e) => handleInputChange('expected_participants', e.target.value)}
                />
              </FormGroup>
            </FormGrid>
          </FormSection>

          <FormSection>
            <SectionTitle>Game Description</SectionTitle>
            <FormGroup>
              <FormLabel>Description</FormLabel>
              <FormTextarea
                placeholder="Describe your escape room game..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={4}
              />
            </FormGroup>
          </FormSection>

          <FormButtonContainer>
            <SaveButton onClick={handleSave}>
              <Save size={20} />
              Continue
            </SaveButton>
            <LoadButton onClick={handleSaveRoomDetails}>
              <CloudDownload size={20} />
              Load Template
            </LoadButton>
            <CancelButton onClick={onBack}>
              Cancel
            </CancelButton>
          </FormButtonContainer>
        </CreateGameForm>
      </CreateGameContainer>

      {showTemplateModal && (
        <AssetLibraryModal
          isOpen={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          onConfirm={handleLoadTemplate}
          title="Select a Game Template"
          gameData={formData}
        />
      )}
    </Container>
  );
};

export default CreateGame;
