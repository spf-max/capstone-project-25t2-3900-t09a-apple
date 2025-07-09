import React, { useState, useRef } from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const UploadModalTitle = styled(Modal.Title)`
  font-size: 28px;
`;

const UploadModalBody = styled(Modal.Body)`
  font-size: 18px;
  text-align: center;
`;

const UploadModalFooter = styled(Modal.Footer)`
  border: none;
  display: flex;
  justify-content: center;
  gap: 30px;
`;

const UploadModalButton = styled(Button)`
  font-size: 18px;
`;

const UploadFrame = styled.div`
  border: 2px dashed #C0C0C0;
  border-radius: 8px;
  padding: 40px 20px;
  margin: 20px 0;
  cursor: pointer;
  transition: all 0.3s ease;
  background-color: #F3F4F5;
  
  &:hover {
    border-color: #007BFF;
    background-color: #E9ECEF;
  }
  
  &.drag-over {
    border-color: #007BFF;
    background-color: #E3F2FD;
  }
`;

const PreviewContainer = styled.div`
  margin: 20px 0;
  position: relative;
`;

const PreviewImage = styled.img`
  max-width: 100%;
  max-height: 300px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
`;

const RemoveButton = styled(Button)`
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 5px 10px;
  font-size: 12px;
  border-radius: 12px
`;

const FileInput = styled.input`
  display: none;
`;

const UploadText = styled.div`
  color: #6c757d;
  
  .upload-icon {
    font-size: 48px;
    margin-bottom: 10px;
  }
  
  .main-text {
    font-size: 18px;
    margin-bottom: 5px;
    color: #575F69;
  }
  
  .sub-text {
    font-size: 14px;
    color: #6C757D;
  }
`;

const ErrorMessageContainer = styled.div`
  font-size: 14px;
  font-weight: bold;
  color: #FF5C4B;
  text-align: center;
  margin-bottom: 15px;
  min-height: 20px;
`;

const AvatarUploadModal = ({ show, onHide, onUpload, title = "Upload Image" }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (file) => {
    if (file && file.type.startsWith('image/')) {
      // Check file size (limit to 1MB)
      if (file.size > 1024 * 1024) {
        setErrorMessage('File size must be smaller than 1MB.');
        return;
      }
      
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setPreviewUrl(e.target.result);
      reader.readAsDataURL(file);
      setErrorMessage('');
    } else {
      setErrorMessage('Please upload a picture in JPG, PNG, or GIF format.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (selectedFile && onUpload) {
      try {
        await onUpload(selectedFile);
        handleClose();
      } catch (error) {
        console.error('Upload failed:', error);
        throw error;
      }
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setDragOver(false);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onHide();
  };

  const handleAreaClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Modal 
      show={show} 
      onHide={handleClose} 
      centered
      scrollable 
      size="jg"
      backdrop="static"
      keyboard={true}
    >
      <Modal.Header closeButton>
        <UploadModalTitle>{title}</UploadModalTitle>
      </Modal.Header>
      <UploadModalBody>
        {!previewUrl ? (
          <UploadFrame
            className={dragOver ? 'drag-over' : ''}
            onClick={handleAreaClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <UploadText>
              <div className="upload-icon">📷</div>
              <div className="main-text">Click or drag to upload</div>
              <div className="sub-text">JPG, PNG, or GIF only</div>
            </UploadText>
          </UploadFrame>
        ) : (
          <PreviewContainer>
            <PreviewImage src={previewUrl} alt="Preview" />
            <RemoveButton 
              variant="danger" 
              size="sm" 
              onClick={handleRemoveImage}
            >
              Remove
            </RemoveButton>
          </PreviewContainer>
        )}
        
        <FileInput
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
        />
        
        {selectedFile && (
          <div style={{ marginTop: '15px', fontSize: '14px', color: '#5F676E' }}>
            <strong>Selected:</strong> {selectedFile.name}
          </div>
        )}
        
        <ErrorMessageContainer>
          {errorMessage || ''}
        </ErrorMessageContainer>
      </UploadModalBody>
      <UploadModalFooter>
        <UploadModalButton variant="secondary" onClick={handleClose}>
          Cancel
        </UploadModalButton>
        <UploadModalButton 
          variant="primary" 
          onClick={handleUpload}
          disabled={!selectedFile}
        >
          Upload
        </UploadModalButton>
      </UploadModalFooter>
    </Modal>
  );
};

export default AvatarUploadModal;
