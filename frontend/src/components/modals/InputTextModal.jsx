import React, { useState } from "react";
import { X } from "lucide-react";
import { styled, createGlobalStyle } from "styled-components";

import SimpleBar from 'simplebar-react';
import 'simplebar-react/dist/simplebar.min.css';
import { ToastContainer, toast } from 'react-toastify';

import modalTitleFont from "../../assets/fonts/BungeeTint-Regular.ttf";
import BackgroundImage from "../../assets/puzzle-background/puzzleBackground1.webp";

const FontStyles = createGlobalStyle`
  @font-face {
    font-family: 'BungeeTint';
    src: url(${modalTitleFont}) format('truetype');
  }
`;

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
  position: relative;
  background: url(${BackgroundImage}) no-repeat center center;
  background-size: cover;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 768px;
  width: 100%;
  height: 768px;
  color: #000000;
  overflow: hidden;
`;

const ModalHeader = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
`;

const ModalTitle = styled.h3`
  font-family: 'BungeeTint';
  font-size: 1.8rem;
  margin: 0;
`;

const CloseButton = styled.button`
  background: rgba(255, 255, 255, 0.3);
  border: none;
  color: white;
  padding: 0.3rem;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.3s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.5);
  }
`;

const Body = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 70%;
  background: rgba(255, 255, 255, 0.85);
  padding: 1rem;
  border-radius: 12px;
  text-align: center;
  height: 250px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ScrollContainer = styled(SimpleBar)`
  flex: 1;
  overflow-x: hidden;
  padding-right: 20px;
  
  .simplebar-scrollbar:before {
    background-color: #F02D2D;
    border-radius: 8px;
  }
`;

const Question = styled.p`
  font-size: 1.2rem;
  font-weight: bold;
  color: #111;
  margin-bottom: 1rem;
`;

const AttemptInfo = styled.div`
  margin-top: 1.3rem;
  padding: 0.8rem;
  border-radius: 8px;
  text-align: center;
`;

const AttemptCount = styled.span`
  font-size: 0.9rem;
  color: #92400E;
  font-weight: 500;
`;

const AnswerInput = styled.textarea`
  margin-top: 1rem;
  width: 100%;
  min-height: 1.5rem;
  max-height: 120px;
  padding: 0.6rem 1rem;
  border-radius: 8px;
  border: 2px solid #ccc;
  font-size: 1rem;
  line-height: 1.2;
  outline: none;
  resize: none;
  overflow: hidden;
  transition: all 0.3s ease;

  &:focus {
    border-color: #2BB9D9;
    box-shadow: 0 0 0 3px rgba(43, 185, 217, 0.2);
  }

  &:disabled {
    background: #F3F4F5;
    cursor: not-allowed;
  }
`;

const ModalFooter = styled.div`
  position: absolute;
  bottom: 1rem;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  gap: 0.8rem;
`;

const Button = styled.button`
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 8px;
  font-weight: bold;
  cursor: pointer;
  background: ${({ variant }) => {
    if (variant === 'primary') return '#2BB9D9';
    if (variant === 'warning') return '#F59E0B';
    return '#6b7280';
  }};
  color: white;
  opacity: ${({ disabled }) => (disabled ? 0.6 : 1)};
  transition: all 0.3s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }

  &:disabled {
    cursor: not-allowed;
  }
`;

const TextInputModal = ({ show, onHide, puzzle, attemptCount, onSubmit }) => {
  const [answer, setAnswer] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const resetModal = () => {
    setAnswer("");
    setIsSubmitted(false);
    setIsCorrect(false);
  };

  const handleChange = (e) => {
    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
    setAnswer(textarea.value);
  };

  const handleSubmit = () => {
    if (!answer.trim()) return;

    const userAnswer = answer.trim().toLowerCase();
    const correctAnswer = puzzle.answer.trim().toLowerCase();

    const keywords = correctAnswer.split(/\s+/);

    const isAllKeywordsPresent = keywords.every(keyword =>
      new RegExp(`\\b${keyword}\\b`, 'i').test(userAnswer)
    );

    const correct = userAnswer === correctAnswer || isAllKeywordsPresent;
    setIsCorrect(correct);
    setIsSubmitted(true);

    if (onSubmit) {
      onSubmit({
        selectedOption: answer,
        isCorrect: correct,
        puzzle
      });
    }

    if (correct) {
      toast.success("Correct! Puzzle solved!");
    } else {
      toast.error("Incorrect answer. Think carefully and try again.");
    }
  };

  const handleRetry = () => resetModal();
  const handleClose = () => {
    resetModal();
    onHide();
  };

  return (
    <Overlay onClick={handleClose}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <FontStyles />
        <ToastContainer
          position="top-center"
          autoClose={5000}
          hideProgressBar={false}
          closeOnClick
          pauseOnHover
          draggable
          theme="light"
          style={{
            zIndex: 10000,
          }}
        />
        <ModalHeader>
          <ModalTitle>Short Answer Question</ModalTitle>
          <CloseButton onClick={handleClose}>
            <X size={20} />
          </CloseButton>
        </ModalHeader>

        <Body>
          <ScrollContainer style={{ maxHeight: '100%' }}>
            <Question>{puzzle.question}</Question>

            <AnswerInput
              value={answer}
              onChange={handleChange}
              placeholder="Enter your answer..."
              disabled={isSubmitted}
            />

            {attemptCount > 0 && (
              <AttemptInfo>
                <AttemptCount>
                  Previous attempts: {attemptCount}
                </AttemptCount>
              </AttemptInfo>
            )}
          </ScrollContainer>
        </Body>

        <ModalFooter>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          {isSubmitted && !isCorrect && (
            <Button variant="warning" onClick={handleRetry}>
              Try Again
            </Button>
          )}
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={!answer || isSubmitted}
          >
            {isSubmitted ? 'Submitted' : 'Submit Answer'}
          </Button>
        </ModalFooter>
      </ModalContainer>
    </Overlay>
  );
};

export default TextInputModal;
