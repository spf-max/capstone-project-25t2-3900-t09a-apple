import { Bell } from 'lucide-react';
import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import styled from 'styled-components';

const ReminderModalTitle = styled(Modal.Title)`
  font-size: 28px;
`;

const ReminderModalBody = styled(Modal.Body)`
  font-size: 18px;
  
  strong {
    word-wrap: break-word;
    word-break: break-word;
    line-height: 1.4;
    display: inline-block;
    max-width: 100%;
  }
`;

const ReminderModalFooter = styled(Modal.Footer)`
  border: none;
  display: flex;
  justify-content: center;
`;

const GotItModalButton = styled(Button)`
  font-size: 18px;
  justify-content: space-between;
`;

const ReminderModalButton = styled(Button)`
  font-size: 18px;
  justify-content: space-between;
`;

const ReminderModal = ({ show, onHide, onConfirm, title = 'Heads up' }) => {
  return (
    <Modal show={show} onHide={onHide} centered dialogClassName="modal-60w">
      <Modal.Header closeButton>
        <ReminderModalTitle>{title} <Bell size={'20'}/> </ReminderModalTitle>
      </Modal.Header>
      <ReminderModalBody>
        <strong>Escape hotspots are required for players to finish the game.</strong>
        <br />
        Make sure you've added one before saving.
      </ReminderModalBody>
      <ReminderModalFooter>
        <GotItModalButton variant="primary" onClick={onHide}>
          Got it!
        </GotItModalButton>
        <ReminderModalButton variant="danger" onClick={onConfirm}>
          Remind me later
        </ReminderModalButton>
      </ReminderModalFooter>
    </Modal>
  );
};

export default ReminderModal;
