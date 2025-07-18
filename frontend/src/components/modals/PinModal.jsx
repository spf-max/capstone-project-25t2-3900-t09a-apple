import React, { useState } from 'react';
import { Modal, Button, Form, InputGroup } from 'react-bootstrap';
import { Copy, Check } from 'lucide-react';
import styled from 'styled-components';

const PinModalBody = styled(Modal.Body)`
  font-size: 18px;
  text-align: center;
  padding: 2rem;
`;

const PinDisplay = styled.div`
  background-color: #f8f9fa;
  border: 2px solid #dee2e6;
  border-radius: 8px;
  padding: 1rem;
  margin: 1rem 0;
  font-size: 2rem;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  letter-spacing: 0.5rem;
  color: #495057;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const PinModalFooter = styled(Modal.Footer)`
  border: none;
  display: flex;
  justify-content: center;
  gap: 15px;
`;

const ActionButton = styled(Button)`
  font-size: 16px;
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const PinModal = ({ show, onHide, roomTitle, pin, onGeneratePin, isGenerating }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyPin = async () => {
    if (pin) {
      try {
        await navigator.clipboard.writeText(pin);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy PIN:', err);
      }
    }
  };


  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Room Access PIN</Modal.Title>
      </Modal.Header>
      <PinModalBody>
        <h5>Generate a PIN for students to join the room:</h5>
        <h6>"{roomTitle}"</h6>
        
        <PinDisplay>
          {isGenerating ? 'Generating...' : pin || '----'}
        </PinDisplay>

        {pin && (
          <p className="text-muted">
            Students can use this 4-digit PIN to join your game room.
          </p>
        )}
      </PinModalBody>
      <PinModalFooter>
        {!pin && (
          <ActionButton 
            variant="primary" 
            onClick={onGeneratePin}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate PIN'}
          </ActionButton>
        )}
        
        {pin && (
          <ActionButton 
            variant="primary" 
            onClick={handleCopyPin}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied!' : 'Copy PIN'}
          </ActionButton>
        )}
        
        <ActionButton variant="secondary" onClick={onHide}>
          Close
        </ActionButton>
      </PinModalFooter>
    </Modal>
  );
};

export default PinModal;