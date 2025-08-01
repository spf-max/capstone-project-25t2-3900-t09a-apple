import React, { useState, useEffect, useMemo } from 'react';
import { X, Library, Filter, Trash2 } from 'lucide-react';
import styled from 'styled-components';
import ConfirmModal from '../modals/ConfirmModal';
import api from '../../utils/api';
import { ToastContainer, toast } from 'react-toastify';

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

const ModalContainer = styled.div`
  background-color: #ffffff;
  border-radius: 12px;
  width: 90%;
  max-width: 1200px;
  height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #e9ecef;
  background-color: #f8f9fa;
`;

const LibraryHeader = styled.div`
  background-color: #ffffff;
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
`;

const FilterBar = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const FilterLabel = styled.span`
  font-size: 14px;
  color: #7f8c8d;
  font-weight: 500;
`;

const FilterSelect = styled.select`
  padding: 8px 12px;
  border: 1px solid #e9ecef;
  border-radius: 6px;
  font-size: 14px;
  background-color: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #3498db;
  }

  &:hover {
    border-color: #bdc3c7;
  }
`;

const ModalTitle = styled.h2`
  margin: 0;
  color: #2c3e50;
  font-size: 24px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const TitleIcon = styled(Library)`
  color: #3498db;
`;

const CloseButton = styled.button`
  padding: 8px;
  border: none;
  background: none;
  cursor: pointer;
  color: #7f8c8d;
  border-radius: 6px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background-color: #e9ecef;
    color: #2c3e50;
  }
`;

const ModalBody = styled.div`
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const ModalFooter = styled.div`
  padding: 16px 24px;
  border-top: 1px solid #e9ecef;
  background-color: #f8f9fa;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const FooterActions = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
`;

const FooterButton = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  align-items: flex-end;

  &.secondary {
    background-color: #e9ecef;
    color: #2c3e50;

    &:hover {
      background-color: #d5dbdb;
    }
  }

  &.primary {
    background-color: #3498db;
    color: #ffffff;

    &:hover {
      background-color: #2980b9;
    }

    &:disabled {
      background-color: #bdc3c7;
      cursor: not-allowed;
    }
  }
`;

const TemplateGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  padding: 16px;
  overflow-y: auto;
`;

const TemplateCard = styled.div`
  background-color: #ffffff;
  border-radius: 8px;
  border: 2px solid ${props => (props.selected ? '#3498db' : '#e9ecef')};
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  flex-direction: column;
  height: ${props => props.expanded ? '280px' : '100px'};
  min-height: 100px;
  max-height: 280px;

  &:hover {
    border-color: #3498db;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
`;

const CardContent = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
`;

const CardHeader = styled.div`
  flex-shrink: 0;
  margin-bottom: ${props => props.expanded ? '8px' : '0'};
`;

const TemplateDetails = styled.div`
  flex: 1;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e9ecef;
  font-size: 13px;
  color: #5a6c7d;
  
  .detail-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 6px;
    flex-shrink: 0;
    
    &:last-of-type {
      margin-bottom: 8px;
    }
  }
  
  .detail-label {
    font-weight: 500;
    color: #7f8c8d;
  }
  
  .detail-value {
    color: #2c3e50;
  }
  
  .description {
    flex: 1;
    margin-top: 8px;
    padding: 8px;
    background-color: #FDFEFF;
    border-radius: 4px;
    font-style: italic;
    color: #7f8c8d;
    line-height: 1.4;
    overflow-y: auto;
    max-height: 80px;

    &::-webkit-scrollbar {
      width: 6px;
    }
    
    &::-webkit-scrollbar-track {
      background: #F1F1F1;
      border-radius: 3px;
    }
    
    &::-webkit-scrollbar-thumb {
      background: #CED4D9;
      border-radius: 3px;
    }
    
    &::-webkit-scrollbar-thumb:hover {
      background: #95a5a6;
    }
  }
`;

const TemplateName = styled.h4`
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
`;

const TemplateMeta = styled.div`
  font-size: 14px;
  color: #7f8c8d;
  display: flex;
  justify-content: space-between;
`;

const ResultsInfo = styled.div`
  padding: 12px 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  color: #7f8c8d;
  font-size: 14px;
`;

const DeleteTemplateButton = styled.button`
  border: none;
  border-radius: 6px;
  cursor: pointer;
  margin-top: -1px;
  background-color: transparent;
  transition: all 0.2s;
  
  &:hover {
    background-color: #EDEDED;
  }
`

const AssetLibraryModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  gameData
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState([]);
  const [expandedTemplates, setExpandedTemplates] = useState(new Set());
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await api.get('/game-templates');
        setTemplates(Array.isArray(res) ? res : []);
      } catch (err) {
        console.error('Failed to fetch templates', err);
        setTemplates([]);
      }
    };
    if (isOpen) {
      fetchTemplates();
    }
  }, [isOpen]);


  const handleSelectTemplate = (template) => {
    setSelectedTemplate([template]);
  };

  const handleTemplateExpansion = (templateId, e) => {
    e.stopPropagation();
    setExpandedTemplates(prev => {
      const newSet = new Set(prev);
      if (newSet.has(templateId)) {
        newSet.delete(templateId);
      } else {
        newSet.add(templateId);
      }
      return newSet;
    });
  };

  const handleCardClick = (template, e) => {
    handleSelectTemplate(template);
    handleTemplateExpansion(template.id, e);
  };

  const handleConfirm = () => {
    if (onConfirm && selectedTemplate.length > 0) {
      onConfirm({
        gameData,
        template: selectedTemplate[0]
      });
    }  
    handleClose();
  };

  const handleClose = () => {
    setSelectedTemplate([]);
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setExpandedTemplates(new Set());
    onClose();
  };

  const handleDeleteTemplate = (template) => {
    setTemplateToDelete(template);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!templateToDelete) return;
    try {
      await api.delete(`/game-templates/${templateToDelete.id}`);
      setTemplates(prevTemplates =>
        prevTemplates.filter(t => t.id !== templateToDelete.id)
      );
      toast.success(`Template "${templateToDelete.name}" deleted successfully.`);
      setTemplateToDelete(null);
      setShowDeleteModal(false);
    } catch (error) {
      toast.error('Failed to delete template. Please try again later.');
    }
  };

  const handleDeleteCancel = () => {
    setTemplateToDelete(null);
    setShowDeleteModal(false);
  };

  const filteredTemplates = useMemo(() => {
    if (!Array.isArray(templates)) return [];

    return templates.filter(asset => {
      // Category filter
      if (selectedCategory !== 'all') {
        if (!asset.category) return false;
        const assetCategory = asset.category.toLowerCase();
        const filterCategory = selectedCategory.toLowerCase();
        if (assetCategory !== filterCategory) return false;
      }

      // Difficulty filter (using level)
      if (selectedDifficulty !== 'all') {
        if (!asset.level) return false;
        const assetLevel = asset.level.toLowerCase();
        const filterLevel = selectedDifficulty.toLowerCase();
        if (assetLevel !== filterLevel) return false;
      }

      return true;
    });
  }, [templates, selectedCategory, selectedDifficulty]);

  if (!isOpen) return null;

  return (
    <>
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
      <ModalOverlay>
        <ModalContainer onClick={(e) => e.stopPropagation()}>
          <ModalHeader>
            <ModalTitle>
              <TitleIcon size={24} />
              {title}
            </ModalTitle>
            <CloseButton onClick={handleClose}>
              <X size={20} />
            </CloseButton>
          </ModalHeader>

          <ModalBody>
            <LibraryHeader>
              <FilterBar>
                <FilterGroup>
                  <Filter size={16} color="#7f8c8d" />
                  <FilterLabel>Category:</FilterLabel>
                  <FilterSelect
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    <option value="chemistry">Chemistry</option>
                    <option value="statistics">Statistics</option>
                  </FilterSelect>
                </FilterGroup>

                <FilterGroup>
                  <FilterLabel>Difficulty:</FilterLabel>
                  <FilterSelect
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                  >
                    <option value="all">All Levels</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </FilterSelect>
                </FilterGroup>
              </FilterBar>
            </LibraryHeader>

            <ResultsInfo>
              Showing {filteredTemplates.length} of {templates.length} templates
            </ResultsInfo>

            {filteredTemplates.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                color: '#7f8c8d'
              }}>
                {templates.length === 0 ?
                  'No templates found.' :
                  'No templates match your current filters.'
                }
              </div>
            ) : (
              <TemplateGrid>
                {filteredTemplates.map(template => {
                  const isExpanded = expandedTemplates.has(template.id);
                  const isSelected = selectedTemplate.some(a => a.id === template.id);

                  const puzzleCount = template.backgrounds?.reduce((total, bg) => {
                    return total + (bg.hotspots?.filter(h => h.type === 'puzzle' || h.puzzle).length || 0);
                  }, 0) || 0;

                  return (
                    <TemplateCard
                      key={template.id}
                      selected={isSelected}
                      expanded={isExpanded}
                      onClick={(e) => handleCardClick(template, e)}
                    >
                      <CardContent>
                        <CardHeader expanded={isExpanded}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <TemplateName>{template.name}</TemplateName>
                            <DeleteTemplateButton onClick={(e) => { e.stopPropagation(); handleDeleteTemplate(template); }}>
                              <Trash2 size={16} style={{ color: '#F25742', marginTop: '-3.5px' }} />
                            </DeleteTemplateButton>
                          </div>
                          <TemplateMeta>
                            <span>{template.category}</span>
                            <span>{template.level}</span>
                          </TemplateMeta>
                        </CardHeader>

                        {isExpanded && (
                          <TemplateDetails>
                            <div className="detail-row">
                              <span className="detail-label">Time Limit:</span>
                              <span className="detail-value">{template.time_limit} min</span>
                            </div>
                            <div className="detail-row">
                              <span className="detail-label">Scenes:</span>
                              <span className="detail-value">{template.backgrounds?.length || 0}</span>
                            </div>
                            <div className="detail-row">
                              <span className="detail-label">Puzzles:</span>
                              <span className="detail-value">{puzzleCount}</span>
                            </div>
                            {template.description && (
                              <div className="description">
                                {template.description}
                              </div>
                            )}
                          </TemplateDetails>
                        )}
                      </CardContent>
                    </TemplateCard>
                  );
                })}
              </TemplateGrid>
            )}
          </ModalBody>

          <ModalFooter>
            {selectedTemplate.length > 0 ? (
              <FooterActions style={{ justifyContent: 'flex-end', width: '100%' }}>
                <FooterButton
                  className="primary"
                  onClick={handleConfirm}
                >
                  Load Template
                </FooterButton>
                <FooterButton className="secondary" onClick={handleClose}>
                  Cancel
                </FooterButton>
              </FooterActions>
            ) : (
              <FooterActions style={{ justifyContent: 'flex-end', width: '100%' }}>
                <FooterButton className="primary" onClick={handleClose}>
                  Cancel
                </FooterButton>
              </FooterActions>
            )}
          </ModalFooter>
        </ModalContainer>

        {showDeleteModal && (
          <ConfirmModal
            show={showDeleteModal}
            onHide={handleDeleteCancel}
            onConfirm={handleDeleteConfirm}
            title="Delete Template"
            message="Are you sure you want to delete this template?"
            itemName={templateToDelete?.name}
          />
        )}
      </ModalOverlay>
    </>
  );
};

export default AssetLibraryModal;
