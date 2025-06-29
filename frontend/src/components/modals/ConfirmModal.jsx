import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const ConfirmModalTitle = styled(Modal.Title)`
  font-size: 28px;
`;

const ConfirmModalBody = styled(Modal.Body)`
  font-size: 18px;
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
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <ConfirmModalTitle>{title}</ConfirmModalTitle>
      </Modal.Header>
      <ConfirmModalBody>
        {message}
        {itemName && (
          <>
            <br />
            <strong>&quot;{itemName}&quot;</strong>?<br /><br />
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
