import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const SuccessModalBody = styled(Modal.Body)`
  font-size: 18px;
  
  p {
    word-wrap: break-word;
    word-break: break-word;
    line-height: 1.5;
    margin: 0;
  }
`;

const SuccessModalFooter = styled(Modal.Footer)`
  border: none;
  display: flex;
  justify-content: flex-end;
  gap: 30px;
`;

const SuccessModalButton = styled(Button)`
  font-size: 18px;
`;

const SuccessModal = ({ show, onHide, title, message }) => {
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <SuccessModalBody>
        <p>{message}</p>
      </SuccessModalBody>
      <SuccessModalFooter>
        <SuccessModalButton variant="primary" onClick={onHide}>
          Close
        </SuccessModalButton>
      </SuccessModalFooter>
    </Modal>
  );
};

export default SuccessModal;
