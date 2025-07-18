import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, Plus, Edit2, Trash2, Eye, Upload, Library, Settings, BookmarkPlus } from 'lucide-react';
import styled from 'styled-components';

const LibraryManagerContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f8f9fa;
`;

const ManagerHeader = styled.div`
  background-color: #ffffff;
  padding: 24px;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
`;

const HeaderTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
`;

const HeaderTitle = styled.h1`
  margin: 0;
  color: #2c3e50;
  font-size: 28px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const TitleIcon = styled(Library)`
  color: #3498db;
`;

const HeaderStats = styled.div`
  display: flex;
  gap: 24px;
  color: #7f8c8d;
  font-size: 14px;
`;

const StatItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const SearchFilterRow = styled.div`
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
`;

const SearchContainer = styled.div`
  position: relative;
  flex: 1;
  max-width: 400px;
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
`;

const SearchIcon = styled(Search)`
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #95a5a6;
`;

const FilterGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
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
`;

const ActionButtonGroup = styled.div`
  display: flex;
  gap: 12px;
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  &.primary {
    background-color: #3498db;
    color: #ffffff;

    &:hover {
      background-color: #2980b9;
    }
  }

  &.secondary {
    background-color: #e9ecef;
    color: #2c3e50;

    &:hover {
      background-color: #d5dbdb;
    }
  }
`;

const ManagerContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
`;

const AssetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
`;

const AssetCard = styled.div`
  background-color: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid #e9ecef;
  transition: all 0.2s ease;
  cursor: pointer;

  &:hover {
    border-color: #3498db;
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
  }
`;

const AssetPreview = styled.div`
  width: 100%;
  height: 180px;
  background-color: #f1f3f5;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;

  ${props => props.type === 'background' && props.src && `
    background-image: url(${props.src});
    background-size: cover;
    background-position: center;
  `}
`;

const AssetIcon = styled.div`
  font-size: 64px;
  color: ${props => props.color || '#95a5a6'};
`;

const AssetInfo = styled.div`
  padding: 16px;
`;

const AssetName = styled.h3`
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  line-height: 1.2;
`;

const AssetDescription = styled.p`
  margin: 0 0 12px 0;
  font-size: 14px;
  color: #7f8c8d;
  line-height: 1.4;
  height: 40px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
`;

const AssetMeta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const AssetType = styled.span`
  font-size: 12px;
  color: #ffffff;
  padding: 4px 8px;
  background-color: ${props => props.color || '#95a5a6'};
  border-radius: 4px;
  font-weight: 500;
  text-transform: uppercase;
`;

const AssetCategory = styled.span`
  font-size: 12px;
  color: #7f8c8d;
  padding: 4px 8px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border: 1px solid #e9ecef;
`;

const AssetActions = styled.div`
  display: flex;
  gap: 8px;
  padding: 0 4px;
`;

const AssetActionButton = styled.button`
  flex: 1;
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;

  &.view {
    background-color: #f8f9fa;
    color: #2c3e50;

    &:hover {
      background-color: #e9ecef;
    }
  }

  &.edit {
    background-color: #3498db;
    color: #ffffff;

    &:hover {
      background-color: #2980b9;
    }
  }

  &.delete {
    background-color: #e74c3c;
    color: #ffffff;

    &:hover {
      background-color: #c0392b;
    }
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 80px 20px;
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
  margin: 0 0 20px 0;
  font-size: 14px;
`;

const PersonalLibraryManager = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  // Load personal library data from localStorage
  const [personalAssets, setPersonalAssets] = useState(() => {
    try {
      const savedLibrary = localStorage.getItem('personalLibrary');
      if (savedLibrary) {
        const parsedLibrary = JSON.parse(savedLibrary);
        return parsedLibrary.length > 0 ? parsedLibrary : [];
      }
      return [];
    } catch (error) {
      console.error('Error loading personal library:', error);
      return [];
    }
  });

  // Listen for personalLibrary updates
  useEffect(() => {
    const handleLibraryUpdate = () => {
      try {
        const savedLibrary = localStorage.getItem('personalLibrary');
        if (savedLibrary) {
          const parsedLibrary = JSON.parse(savedLibrary);
          setPersonalAssets(parsedLibrary);
        }
      } catch (error) {
        console.error('Error loading personal library:', error);
      }
    };

    window.addEventListener('personalLibraryUpdated', handleLibraryUpdate);
    return () => window.removeEventListener('personalLibraryUpdated', handleLibraryUpdate);
  }, []);

  // Filter assets based on search and filters
  const filteredAssets = useMemo(() => {
    return personalAssets.filter(asset => {
      if (searchQuery && !asset.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (selectedCategory !== 'all' && asset.category !== selectedCategory) return false;
      if (selectedType !== 'all' && asset.type !== selectedType) return false;
      return true;
    });
  }, [personalAssets, searchQuery, selectedCategory, selectedType]);

  const getAssetTypeColor = (type) => {
    const colors = {
      background: '#3498db',
      puzzle: '#e74c3c',
      clue: '#f39c12'
    };
    return colors[type] || '#95a5a6';
  };

  const getAssetIcon = (type) => {
    const icons = {
      background: '🖼️',
      puzzle: '🧩',
      clue: '💡'
    };
    return icons[type] || '📄';
  };

  const handleEditAsset = (asset) => {
    console.log('Edit asset:', asset);
    // TODO: Open edit modal
  };

  const handleDeleteAsset = (asset) => {
    if (window.confirm(`Are you sure you want to delete "${asset.name}"?`)) {
      try {
        // Remove from localStorage
        const existingLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
        const updatedLibrary = existingLibrary.filter(a => a.id !== asset.id);
        localStorage.setItem('personalLibrary', JSON.stringify(updatedLibrary));
        
        // Update local state
        setPersonalAssets(prev => prev.filter(a => a.id !== asset.id));
        
        // Trigger custom event to notify other components
        window.dispatchEvent(new CustomEvent('personalLibraryUpdated'));
      } catch (error) {
        console.error('Error deleting asset:', error);
        alert('Failed to delete asset. Please try again.');
      }
    }
  };

  const handleViewAsset = (asset) => {
    console.log('View asset:', asset);
    // TODO: Open preview modal
  };

  const handleCreateNew = () => {
    console.log('Create new asset');
    // TODO: Open creation modal
  };

  const assetStats = {
    total: personalAssets.length,
    backgrounds: personalAssets.filter(a => a.type === 'background').length,
    puzzles: personalAssets.filter(a => a.type === 'puzzle').length,
    clues: personalAssets.filter(a => a.type === 'clue').length
  };

  return (
    <LibraryManagerContainer>
      <ManagerHeader>
        <HeaderTop>
          <div>
            <HeaderTitle>
              <TitleIcon size={32} />
              My Personal Library
            </HeaderTitle>
            <HeaderStats>
              <StatItem>
                <span>Total Assets: <strong>{assetStats.total}</strong></span>
              </StatItem>
              <StatItem>
                <span>Backgrounds: <strong>{assetStats.backgrounds}</strong></span>
              </StatItem>
              <StatItem>
                <span>Puzzles: <strong>{assetStats.puzzles}</strong></span>
              </StatItem>
              <StatItem>
                <span>Clues: <strong>{assetStats.clues}</strong></span>
              </StatItem>
            </HeaderStats>
          </div>
          
          <ActionButtonGroup>
            <ActionButton className="primary" onClick={handleCreateNew}>
              <Plus size={16} />
              Create New Asset
            </ActionButton>
            <ActionButton className="secondary">
              <Upload size={16} />
              Import Assets
            </ActionButton>
          </ActionButtonGroup>
        </HeaderTop>

        <SearchFilterRow>
          <SearchContainer>
            <SearchIcon size={20} />
            <SearchInput
              type="text"
              placeholder="Search your assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </SearchContainer>
          
          <FilterGroup>
            <Filter size={16} color="#7f8c8d" />
            <FilterSelect
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="background">Backgrounds</option>
              <option value="puzzle">Puzzles</option>
              <option value="clue">Clues</option>
            </FilterSelect>
          </FilterGroup>
          
          <FilterGroup>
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
        </SearchFilterRow>
      </ManagerHeader>

      <ManagerContent>
        {filteredAssets.length === 0 ? (
          <EmptyState>
            <EmptyIcon>📚</EmptyIcon>
            <EmptyTitle>
              {personalAssets.length === 0 ? 'Your library is empty' : 'No assets match your search'}
            </EmptyTitle>
            <EmptyText>
              {personalAssets.length === 0 
                ? 'Start creating assets by working on your escape room games, then save them to your personal library!'
                : 'Try adjusting your search terms or filters'
              }
            </EmptyText>
            {personalAssets.length === 0 && (
              <ActionButton className="primary" onClick={handleCreateNew}>
                <BookmarkPlus size={16} />
                Create Your First Asset
              </ActionButton>
            )}
          </EmptyState>
        ) : (
          <AssetGrid>
            {filteredAssets.map(asset => (
              <AssetCard key={asset.id}>
                <AssetPreview type={asset.type} src={asset.src}>
                  {asset.type !== 'background' && (
                    <AssetIcon color={getAssetTypeColor(asset.type)}>
                      {getAssetIcon(asset.type)}
                    </AssetIcon>
                  )}
                </AssetPreview>
                
                <AssetInfo>
                  <AssetName>{asset.name}</AssetName>
                  <AssetDescription>{asset.description}</AssetDescription>
                  
                  <AssetMeta>
                    <AssetType color={getAssetTypeColor(asset.type)}>
                      {asset.type}
                    </AssetType>
                    <AssetCategory>{asset.category}</AssetCategory>
                  </AssetMeta>
                  
                  <AssetActions>
                    <AssetActionButton 
                      className="view"
                      onClick={() => handleViewAsset(asset)}
                    >
                      <Eye size={14} />
                      View
                    </AssetActionButton>
                    <AssetActionButton 
                      className="edit"
                      onClick={() => handleEditAsset(asset)}
                    >
                      <Edit2 size={14} />
                      Edit
                    </AssetActionButton>
                    <AssetActionButton 
                      className="delete"
                      onClick={() => handleDeleteAsset(asset)}
                    >
                      <Trash2 size={14} />
                      Delete
                    </AssetActionButton>
                  </AssetActions>
                </AssetInfo>
              </AssetCard>
            ))}
          </AssetGrid>
        )}
      </ManagerContent>
    </LibraryManagerContainer>
  );
};

export default PersonalLibraryManager;