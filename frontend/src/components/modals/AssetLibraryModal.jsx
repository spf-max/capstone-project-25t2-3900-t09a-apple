import React, { useState, useEffect } from 'react';
import { X, Search, BookOpen, Image, HelpCircle, Lightbulb } from 'lucide-react';
import styled from 'styled-components';

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(5px);
`;

const ModalContainer = styled.div`
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 800px;
  width: 90%;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
`;

const ModalTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
  color: #111827;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  color: #6b7280;
  padding: 0.5rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #f3f4f6;
    color: #374151;
  }
`;

const SearchContainer = styled.div`
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 2.5rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s;

  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
`;

const SearchIcon = styled(Search)`
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #6b7280;
  pointer-events: none;
`;

const SearchWrapper = styled.div`
  position: relative;
`;

const ModalBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
`;

const AssetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
`;

const AssetCard = styled.div`
  border: 2px solid ${props => props.selected ? '#3b82f6' : '#e5e7eb'};
  border-radius: 12px;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.selected ? '#eff6ff' : 'white'};

  &:hover {
    border-color: #3b82f6;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
`;

const AssetImage = styled.img`
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 8px;
  margin-bottom: 0.5rem;
`;

const AssetInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`;

const AssetName = styled.h4`
  font-size: 0.9rem;
  font-weight: 600;
  margin: 0;
  color: #111827;
`;

const AssetType = styled.span`
  font-size: 0.75rem;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 3rem;
  color: #6b7280;
`;

const ModalFooter = styled.div`
  padding: 1.5rem;
  border-top: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const SelectionInfo = styled.span`
  color: #6b7280;
  font-size: 0.9rem;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 0.75rem;
`;

const Button = styled.button`
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;

  ${props => props.variant === 'primary' ? `
    background: #3b82f6;
    color: white;
    &:hover {
      background: #2563eb;
    }
    &:disabled {
      background: #9ca3af;
      cursor: not-allowed;
    }
  ` : `
    background: #f3f4f6;
    color: #374151;
    &:hover {
      background: #e5e7eb;
    }
  `}
`;

const TypeIcon = ({ type }) => {
  switch (type) {
    case 'background':
      return <Image size={16} />;
    case 'puzzle':
      return <HelpCircle size={16} />;
    case 'clue':
      return <Lightbulb size={16} />;
    default:
      return <BookOpen size={16} />;
  }
};

const AssetLibraryModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  assetType, 
  title = "Select Assets from Library",
  multiSelect = true 
}) => {
  const [assets, setAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [selectedAssets, setSelectedAssets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadAssets();
    }
  }, [isOpen, assetType]);

  useEffect(() => {
    const filtered = assets.filter(asset => {
      const matchesSearch = asset.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = !assetType || assetType === 'all' || asset.type === assetType;
      return matchesSearch && matchesType;
    });
    setFilteredAssets(filtered);
  }, [assets, searchTerm, assetType]);

  const loadAssets = () => {
    try {
      // Load from localStorage (personal library)
      const personalLibrary = JSON.parse(localStorage.getItem('personalLibrary') || '[]');
      
      // Add some default/sample assets if needed
      const defaultAssets = [
        {
          id: 'default_bg_1',
          name: 'Office Background',
          type: 'background',
          src: '/api/placeholder/400/300',
          createdAt: new Date().toISOString()
        },
        {
          id: 'default_puzzle_1',
          name: 'Math Puzzle',
          type: 'puzzle',
          question: 'What is 2 + 2?',
          answer: '4',
          options: ['3', '4', '5', '6'],
          createdAt: new Date().toISOString()
        },
        {
          id: 'default_clue_1',
          name: 'First Clue',
          type: 'clue',
          clue_text: 'Look for the key under the desk',
          createdAt: new Date().toISOString()
        }
      ];

      const allAssets = [...personalLibrary, ...defaultAssets];
      setAssets(allAssets);
    } catch (error) {
      console.error('Error loading assets:', error);
      setAssets([]);
    }
  };

  const handleAssetSelect = (asset) => {
    if (multiSelect) {
      setSelectedAssets(prev => {
        const isSelected = prev.find(a => a.id === asset.id);
        if (isSelected) {
          return prev.filter(a => a.id !== asset.id);
        } else {
          return [...prev, asset];
        }
      });
    } else {
      setSelectedAssets([asset]);
    }
  };

  const handleConfirm = () => {
    if (selectedAssets.length > 0) {
      onConfirm(selectedAssets);
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedAssets([]);
    setSearchTerm('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Overlay onClick={handleClose}>
      <ModalContainer onClick={e => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
          <CloseButton onClick={handleClose}>
            <X size={20} />
          </CloseButton>
        </ModalHeader>

        <SearchContainer>
          <SearchWrapper>
            <SearchIcon size={20} />
            <SearchInput
              type="text"
              placeholder="Search assets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </SearchWrapper>
        </SearchContainer>

        <ModalBody>
          {filteredAssets.length === 0 ? (
            <EmptyState>
              <BookOpen size={48} style={{ margin: '0 auto 1rem', display: 'block', opacity: 0.5 }} />
              <p>No assets found in your library.</p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                Create some assets first, then save them to your library to see them here.
              </p>
            </EmptyState>
          ) : (
            <AssetGrid>
              {filteredAssets.map(asset => (
                <AssetCard
                  key={asset.id}
                  selected={selectedAssets.find(a => a.id === asset.id)}
                  onClick={() => handleAssetSelect(asset)}
                >
                  {asset.src && (
                    <AssetImage 
                      src={asset.src} 
                      alt={asset.name}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <AssetInfo>
                    <AssetName>{asset.name}</AssetName>
                    <AssetType>
                      <TypeIcon type={asset.type} />
                      {asset.type}
                    </AssetType>
                  </AssetInfo>
                </AssetCard>
              ))}
            </AssetGrid>
          )}
        </ModalBody>

        <ModalFooter>
          <SelectionInfo>
            {selectedAssets.length} {multiSelect ? 'assets' : 'asset'} selected
          </SelectionInfo>
          <ButtonGroup>
            <Button onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              disabled={selectedAssets.length === 0}
              onClick={handleConfirm}
            >
              Add Selected
            </Button>
          </ButtonGroup>
        </ModalFooter>
      </ModalContainer>
    </Overlay>
  );
};

export default AssetLibraryModal;