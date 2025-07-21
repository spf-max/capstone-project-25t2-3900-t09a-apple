import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, X, Eye, Plus, Image, Puzzle, Lightbulb, ChevronDown, Trash2 } from 'lucide-react';
import styled from 'styled-components';

const LibraryContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f8f9fa;
  border-radius: 12px;
  overflow: hidden;
`;

const LibraryHeader = styled.div`
  background-color: #ffffff;
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
`;

const HeaderTitle = styled.h2`
  margin: 0 0 16px 0;
  color: #2c3e50;
  font-size: 24px;
  font-weight: 600;
`;

const SearchContainer = styled.div`
  position: relative;
  margin-bottom: 16px;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 12px 16px 12px 44px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.2s ease;

  &:focus {
    outline: none;
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
  }

  &::placeholder {
    color: #95a5a6;
  }
`;

const SearchIcon = styled(Search)`
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #95a5a6;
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

const LibraryContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
`;

const AssetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
`;

const AssetCard = styled.div`
  background-color: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e9ecef;
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;

  &:hover {
    border-color: #3498db;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  ${props => props.selected && `
    border-color: #3498db;
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.2);
  `}
`;

const AssetPreview = styled.div`
  width: 100%;
  height: 150px;
  background-color: #f1f3f5;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;

  ${props => props.type === 'background' && `
    background-image: url(${props.src});
    background-size: cover;
    background-position: center;
  `}
`;

const AssetIcon = styled.div`
  font-size: 48px;
  color: ${props => props.color || '#95a5a6'};
`;

const AssetInfo = styled.div`
  padding: 12px;
`;

const AssetName = styled.h4`
  margin: 0 0 4px 0;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const AssetMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
`;

const AssetType = styled.span`
  font-size: 12px;
  color: #7f8c8d;
  padding: 2px 8px;
  background-color: ${props => props.color || '#e9ecef'};
  border-radius: 4px;
  font-weight: 500;
`;

const AssetActions = styled.div`
  display: flex;
  gap: 8px;
`;

const ActionButton = styled.button`
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  background-color: #e9ecef;
  color: #2c3e50;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;

  &:hover {
    background-color: #d5dbdb;
  }

  &.primary {
    background-color: #3498db;
    color: #ffffff;

    &:hover {
      background-color: #2980b9;
    }
  }

  &.danger {
    background-color: #e74c3c;
    color: #ffffff;

    &:hover {
      background-color: #c0392b;
    }
  }
`;

const PreviewModal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

const PreviewContent = styled.div`
  background-color: #ffffff;
  border-radius: 12px;
  max-width: 800px;
  max-height: 90vh;
  width: 100%;
  overflow: hidden;
  position: relative;
`;

const PreviewHeader = styled.div`
  padding: 20px;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const PreviewTitle = styled.h3`
  margin: 0;
  color: #2c3e50;
  font-size: 20px;
`;

const CloseButton = styled.button`
  padding: 8px;
  border: none;
  background: none;
  cursor: pointer;
  color: #7f8c8d;
  border-radius: 4px;
  transition: all 0.2s ease;

  &:hover {
    background-color: #e9ecef;
    color: #2c3e50;
  }
`;

const PreviewBody = styled.div`
  padding: 20px;
  overflow-y: auto;
  max-height: calc(90vh - 80px);
`;

const PreviewImage = styled.img`
  width: 100%;
  height: auto;
  border-radius: 8px;
  margin-bottom: 16px;
`;

const PreviewDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const DetailRow = styled.div`
  display: flex;
  gap: 12px;
`;

const DetailLabel = styled.span`
  font-weight: 600;
  color: #7f8c8d;
  min-width: 120px;
`;

const DetailValue = styled.span`
  color: #2c3e50;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px 20px;
  color: #7f8c8d;
`;

const EmptyIcon = styled.div`
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
`;

const EmptyTitle = styled.h3`
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 20px;
`;

const EmptyText = styled.p`
  margin: 0;
  font-size: 14px;
`;

const CategorySection = styled.div`
  margin-bottom: 32px;
`;

const CategoryHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 8px 0;
  cursor: pointer;
  user-select: none;

  &:hover {
    opacity: 0.8;
  }
`;

const CategoryTitle = styled.h3`
  margin: 0;
  color: #2c3e50;
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CategoryCount = styled.span`
  font-size: 14px;
  color: #7f8c8d;
  font-weight: normal;
`;

const ToggleIcon = styled.div`
  color: #7f8c8d;
  transition: transform 0.2s ease;

  ${props => props.collapsed && `
    transform: rotate(-90deg);
  `}
`;

const AssetLibrary = ({ 
  onSelectAsset, 
  selectedAssets = [], 
  assetType = 'all', 
  onDeleteAsset,
  customAssets = null 
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [previewAsset, setPreviewAsset] = useState(null);
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Personal library data is now stored in localStorage only

  // Use custom assets if provided, otherwise load from localStorage
  const [assets, setAssets] = useState(() => {
    if (customAssets) return customAssets;
    
    try {
      const savedLibrary = localStorage.getItem('personalLibrary');
      if (savedLibrary) {
        const parsedLibrary = JSON.parse(savedLibrary);
        return parsedLibrary; // Return empty array if no assets, don't fall back to defaults
      }
      return [];
    } catch (error) {
      console.error('Error loading personal library:', error);
      return [];
    }
  });

  // Reload assets from localStorage when component mounts or when localStorage changes
  const loadAssetsFromStorage = () => {
    try {
      const savedLibrary = localStorage.getItem('personalLibrary');
      if (savedLibrary) {
        const parsedLibrary = JSON.parse(savedLibrary);
        setAssets(parsedLibrary); // Always use the saved library, even if empty
      } else {
        setAssets([]); // Set empty array if no saved library
      }
    } catch (error) {
      console.error('Error loading personal library:', error);
      setAssets([]); // Set empty array on error
    }
  };

  // Listen for storage changes (when assets are added from other components)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'personalLibrary') {
        loadAssetsFromStorage();
      }
    };

    // Listen for storage events (from other tabs/windows)
    window.addEventListener('storage', handleStorageChange);
    
    // For same-tab updates, we'll use a custom event
    window.addEventListener('personalLibraryUpdated', loadAssetsFromStorage);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('personalLibraryUpdated', loadAssetsFromStorage);
    };
  }, []);

  // Filter assets based on search and filters
  const filteredAssets = useMemo(() => {
    return assets.filter(asset => {
      // Type filter
      if (assetType !== 'all' && asset.type !== assetType) return false;
      
      // Search filter
      if (searchQuery && !asset.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      
      // Category filter
      if (selectedCategory !== 'all' && asset.category !== selectedCategory) return false;
      
      // Difficulty filter
      if (selectedDifficulty !== 'all' && asset.difficulty !== 'all' && asset.difficulty !== selectedDifficulty) return false;
      
      return true;
    });
  }, [assets, assetType, searchQuery, selectedCategory, selectedDifficulty]);

  // Group assets by type for better organization
  const groupedAssets = useMemo(() => {
    const groups = {
      background: [],
      puzzle: [],
      clue: []
    };
    
    filteredAssets.forEach(asset => {
      if (groups[asset.type]) {
        groups[asset.type].push(asset);
      }
    });
    
    return groups;
  }, [filteredAssets]);

  const toggleCategory = (category) => {
    setCollapsedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const getAssetTypeColor = (type) => {
    const colors = {
      background: '#e8f5e9',
      puzzle: '#e3f2fd',
      clue: '#fff3e0'
    };
    return colors[type] || '#f5f5f5';
  };

  const getAssetIcon = (type) => {
    const icons = {
      background: <Image size={48} />,
      puzzle: <Puzzle size={48} />,
      clue: <Lightbulb size={48} />
    };
    return icons[type] || <Image size={48} />;
  };

  const isAssetSelected = (assetId) => {
    return selectedAssets.some(selected => selected.id === assetId);
  };

  const handleSelectAsset = (asset) => {
    if (onSelectAsset) {
      onSelectAsset(asset);
    }
  };

  const handleDeleteAsset = (asset) => {
    try {
      // Remove from localStorage
      const existingLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
      const updatedLibrary = existingLibrary.filter(a => a.id !== asset.id);
      localStorage.setItem('personalLibrary', JSON.stringify(updatedLibrary));
      
      // Update local state
      setAssets(prev => prev.filter(a => a.id !== asset.id));
      
      // Trigger custom event to notify other components
      window.dispatchEvent(new CustomEvent('personalLibraryUpdated'));
      
      if (onDeleteAsset) {
        onDeleteAsset(asset);
      }
    } catch (error) {
      console.error('Error deleting asset:', error);
      alert('Failed to delete asset. Please try again.');
    }
  };

  const renderAssetCard = (asset) => (
    <AssetCard
      key={asset.id}
      selected={isAssetSelected(asset.id)}
      onClick={() => handleSelectAsset(asset)}
    >
      <AssetPreview 
        type={asset.type}
        src={asset.src}
      >
        {asset.type !== 'background' && (
          <AssetIcon color={getAssetTypeColor(asset.type)}>
            {getAssetIcon(asset.type)}
          </AssetIcon>
        )}
      </AssetPreview>
      <AssetInfo>
        <AssetName title={asset.name}>{asset.name}</AssetName>
        <AssetMeta>
          <AssetType color={getAssetTypeColor(asset.type)}>
            {asset.type}
          </AssetType>
          <AssetActions>
            <ActionButton onClick={(e) => {
              e.stopPropagation();
              setPreviewAsset(asset);
            }}>
              <Eye size={14} />
            </ActionButton>
            {!isAssetSelected(asset.id) && (
              <ActionButton 
                className="primary"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectAsset(asset);
                }}
              >
                <Plus size={14} />
              </ActionButton>
            )}
            <ActionButton 
              className="danger"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Are you sure you want to delete "${asset.name}"?`)) {
                  handleDeleteAsset(asset);
                }
              }}
              title="Delete asset"
            >
              <Trash2 size={14} />
            </ActionButton>
          </AssetActions>
        </AssetMeta>
      </AssetInfo>
    </AssetCard>
  );

  const renderAssetSection = (type, title, assets) => {
    if (assets.length === 0) return null;
    
    const isCollapsed = collapsedCategories[type];
    
    return (
      <CategorySection key={type}>
        <CategoryHeader onClick={() => toggleCategory(type)}>
          <CategoryTitle>
            {title}
            <CategoryCount>({assets.length})</CategoryCount>
          </CategoryTitle>
          <ToggleIcon collapsed={isCollapsed}>
            <ChevronDown size={20} />
          </ToggleIcon>
        </CategoryHeader>
        {!isCollapsed && (
          <AssetGrid>
            {assets.map(renderAssetCard)}
          </AssetGrid>
        )}
      </CategorySection>
    );
  };

  return (
    <LibraryContainer>
      <LibraryHeader>
        <HeaderTitle>My Personal Library</HeaderTitle>
        
        <SearchContainer>
          <SearchIcon size={20} />
          <SearchInput
            type="text"
            placeholder="Search your personal assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </SearchContainer>
        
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
              <option value="general">General</option>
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
      
      <LibraryContent>
        {filteredAssets.length === 0 ? (
          <EmptyState>
            <EmptyIcon>🔍</EmptyIcon>
            <EmptyTitle>No assets found</EmptyTitle>
            <EmptyText>
              Try adjusting your search filters or browse all available assets
            </EmptyText>
          </EmptyState>
        ) : (
          <>
            {assetType === 'all' ? (
              <>
                {renderAssetSection('background', 'Backgrounds', groupedAssets.background)}
                {renderAssetSection('puzzle', 'Puzzles', groupedAssets.puzzle)}
                {renderAssetSection('clue', 'Clues', groupedAssets.clue)}
              </>
            ) : (
              <AssetGrid>
                {filteredAssets.map(renderAssetCard)}
              </AssetGrid>
            )}
          </>
        )}
      </LibraryContent>
      
      {/* Preview Modal */}
      {previewAsset && (
        <PreviewModal onClick={() => setPreviewAsset(null)}>
          <PreviewContent onClick={(e) => e.stopPropagation()}>
            <PreviewHeader>
              <PreviewTitle>{previewAsset.name}</PreviewTitle>
              <CloseButton onClick={() => setPreviewAsset(null)}>
                <X size={20} />
              </CloseButton>
            </PreviewHeader>
            <PreviewBody>
              {previewAsset.type === 'background' && previewAsset.src && (
                <PreviewImage src={previewAsset.src} alt={previewAsset.name} />
              )}
              
              <PreviewDetails>
                <DetailRow>
                  <DetailLabel>Type:</DetailLabel>
                  <DetailValue>{previewAsset.type}</DetailValue>
                </DetailRow>
                <DetailRow>
                  <DetailLabel>Category:</DetailLabel>
                  <DetailValue>{previewAsset.category}</DetailValue>
                </DetailRow>
                {previewAsset.difficulty !== 'all' && (
                  <DetailRow>
                    <DetailLabel>Difficulty:</DetailLabel>
                    <DetailValue>{previewAsset.difficulty}</DetailValue>
                  </DetailRow>
                )}
                
                {previewAsset.type === 'puzzle' && (
                  <>
                    <DetailRow>
                      <DetailLabel>Description:</DetailLabel>
                      <DetailValue>{previewAsset.description}</DetailValue>
                    </DetailRow>
                    <DetailRow>
                      <DetailLabel>Question:</DetailLabel>
                      <DetailValue>{previewAsset.question}</DetailValue>
                    </DetailRow>
                    <DetailRow>
                      <DetailLabel>Answer:</DetailLabel>
                      <DetailValue>{previewAsset.answer}</DetailValue>
                    </DetailRow>
                  </>
                )}
                
                {previewAsset.type === 'clue' && (
                  <DetailRow>
                    <DetailLabel>Clue Text:</DetailLabel>
                    <DetailValue>{previewAsset.text}</DetailValue>
                  </DetailRow>
                )}
              </PreviewDetails>
            </PreviewBody>
          </PreviewContent>
        </PreviewModal>
      )}
    </LibraryContainer>
  );
};

export default AssetLibrary;