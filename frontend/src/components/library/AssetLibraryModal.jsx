import React, { useState } from 'react';
import { X, Library } from 'lucide-react';
import styled from 'styled-components';
import AssetLibrary from './AssetLibrary';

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

const SelectedInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #7f8c8d;
  font-size: 14px;
`;

const SelectedCount = styled.span`
  font-weight: 600;
  color: #2c3e50;
`;

const FooterActions = styled.div`
  display: flex;
  gap: 12px;
`;

const FooterButton = styled.button`
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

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

const AssetLibraryModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  assetType = 'all',
  title = 'Select Assets from My Library',
  multiSelect = true,
  onDeleteAsset 
}) => {
  const [selectedAssets, setSelectedAssets] = useState([]);

  const handleSelectAsset = (asset) => {
    if (multiSelect) {
      setSelectedAssets(prev => {
        const isSelected = prev.some(a => a.id === asset.id);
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
    if (onConfirm) {
      onConfirm(selectedAssets);
    }
    handleClose();
  };

  const handleClose = () => {
    setSelectedAssets([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <ModalOverlay onClick={handleClose}>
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
          <AssetLibrary
            onSelectAsset={onConfirm ? handleSelectAsset : null}
            selectedAssets={selectedAssets}
            assetType={assetType}
            onDeleteAsset={onDeleteAsset}
          />
        </ModalBody>
        
        <ModalFooter>
          {onConfirm ? (
            <>
              <SelectedInfo>
                <SelectedCount>{selectedAssets.length}</SelectedCount>
                {selectedAssets.length === 1 ? 'asset' : 'assets'} selected
              </SelectedInfo>
              
              <FooterActions>
                <FooterButton className="secondary" onClick={handleClose}>
                  Cancel
                </FooterButton>
                <FooterButton 
                  className="primary" 
                  onClick={handleConfirm}
                  disabled={selectedAssets.length === 0}
                >
                  Add to Game
                </FooterButton>
              </FooterActions>
            </>
          ) : (
            <FooterActions style={{ justifyContent: 'center', width: '100%' }}>
              <FooterButton className="primary" onClick={handleClose}>
                Close
              </FooterButton>
            </FooterActions>
          )}
        </ModalFooter>
      </ModalContainer>
    </ModalOverlay>
  );
};

export default AssetLibraryModal;