import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const ConfirmModalTitle = styled(Modal.Title)`
  font-size: 28px;
`;

const ConfirmModalBody = styled(Modal.Body)`
  font-size: 18px;
  
  strong {
    word-wrap: break-word;
    word-break: break-word;
    line-height: 1.4;
    display: inline-block;
    max-width: 100%;
  }
`;

const ConfirmModalFooter = styled(Modal.Footer)`
  border: none;
  display: flex;
  justify-content: center;
  gap: 30px;
`;

const ConfirmModalButton = styled(Button)`
  font-size: 18px;
`;

const ConfirmModal = ({ show, onHide, onConfirm, title, message, itemName }) => {
  const needsLargeSize = itemName && itemName.length > 40;
  const truncateTitle = (title, maxLength = 50) => {
    return title && title.length > maxLength 
      ? title.substring(0, maxLength) + '...' 
      : title;
  };
  
  const displayTitle = needsLargeSize ? truncateTitle(itemName, 60) : itemName;
  
  return (
    <Modal show={show} onHide={onHide} centered size={needsLargeSize ? "lg" : undefined}>
      <Modal.Header closeButton>
        <ConfirmModalTitle>{title}</ConfirmModalTitle>
      </Modal.Header>
      <ConfirmModalBody>
        {message}
        {itemName && (
          <>
            <br />
            <strong title={itemName}>&quot;{displayTitle}&quot;</strong>?<br /><br />
            This action can&apos;t be undone.
          </>
        )}
      </ConfirmModalBody>
      <ConfirmModalFooter>
        <ConfirmModalButton variant="secondary" onClick={onHide}>
          Cancel
        </ConfirmModalButton>
        <ConfirmModalButton variant="danger" onClick={onConfirm}>
          Delete
        </ConfirmModalButton>
      </ConfirmModalFooter>
    </Modal>
  );
};

export default ConfirmModal;
