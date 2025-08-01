import React, { useState } from "react";
import { X, ZoomIn } from "lucide-react";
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
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 70%;
  background: rgba(255, 255, 255, 0.85);
  padding: 1rem;
  border-radius: 12px;
  text-align: center;
  height: 380px;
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
  margin-top: 1rem;
  padding: 0.8rem;
  border-radius: 8px;
  text-align: center;
`;

const AttemptCount = styled.span`
  font-size: 0.9rem;
  color: #92400E;
  font-weight: 500;
`;

const OptionsContainer = styled.div`
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
`;

const Option = styled.div`
  background: white;
  padding: 0.6rem 1rem;
  border-radius: 8px;
  border: 2px solid ${({ selected }) => (selected ? '#2BB9D9' : '#ccc')};
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ disabled }) => (disabled ? 0.6 : 1)};
  display: flex;
  align-items: center;
  transition: all 0.3s ease;

  &:hover:not([disabled]) {
    border-color: ${({ selected }) => (selected ? '#2BB9D9' : '#999')};
    transform: translateY(-1px);
  }
`;

const Radio = styled.input`
  margin-right: 0.6rem;
  accent-color: #2BB9D9;
`;

const OptionText = styled.span`
  flex: 1;
  font-size: 1rem;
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

const ImageContainer = styled.div`
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: auto;
`;

const PuzzleImage = styled.div`
  position: relative;
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  transition: transform 0.3s ease;
  
  &:hover {
    transform: scale(1.05);
  }
`;

const PuzzleImageThumbnail = styled.img`
  width: 80px;
  height: 80px;
  object-fit: cover;
  display: block;
`;

const ImageOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  
  ${PuzzleImage}:hover & {
    opacity: 1;
  }
`;

const ZoomIcon = styled(ZoomIn)`
  color: white;
  size: 20px;
`;

const ImageModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(10px);
`;

const ImageModalContainer = styled.div`
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
`;

const FullImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
`;

const ImageCloseButton = styled.button`
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: rgba(0, 0, 0, 0.5);
  border: none;
  color: white;
  padding: 0.5rem;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.3s ease;
  
  &:hover {
    background: rgba(0, 0, 0, 0.7);
  }
`;

const MultipleChoiceModal = ({ show, onHide, puzzle, attemptCount, onSubmit }) => {
  const [selectedOption, setSelectedOption] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  const puzzleImage = puzzle?.image;

  // Convert options to object format if they're still strings
  const normalizedOptions = React.useMemo(() => {
    if (!puzzle?.options || !Array.isArray(puzzle.options)) {
      return [];
    }
    
    // If options are already objects with text/value, use them as is
    if (puzzle.options.length > 0 && typeof puzzle.options[0] === 'object' && puzzle.options[0].text) {
      return puzzle.options;
    }
    
    // Otherwise convert string array to object array
    const converted = puzzle.options
      .filter(opt => opt && (typeof opt === 'string' ? opt.trim() !== '' : true))
      .map(opt => {
        if (typeof opt === 'string') {
          return { text: opt, value: opt };
        }
        // Handle case where opt is an object but doesn't have expected structure
        return { 
          text: opt.text || opt.id || String(opt), 
          value: opt.value || opt.text || opt.id || String(opt) 
        };
      });
    return converted;
  }, [puzzle?.options]);

  const handleImageClick = () => {
    setShowImageModal(true);
  };

  const handleImageModalClose = () => {
    setShowImageModal(false);
  };

  const resetModal = () => {
    setSelectedOption("");
    setIsSubmitted(false);
    setIsCorrect(false);
  };

  const handleOptionSelect = (value) => {
    if (!isSubmitted) setSelectedOption(value);
  };

  const handleSubmit = () => {
    if (!selectedOption) return;
    const correct = selectedOption === puzzle.answer;
    setIsCorrect(correct);
    setIsSubmitted(true);

    if (onSubmit) {
      onSubmit({
        selectedOption,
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
    <>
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
            <ModalTitle>Multiple Choice</ModalTitle>
            <CloseButton onClick={handleClose}>
              <X size={20} />
            </CloseButton>
          </ModalHeader>

          <Body>
            <ScrollContainer style={{ maxHeight: '100%' }}>
              <Question>{puzzle.question}</Question>

              {puzzleImage && (
                <ImageContainer>
                  <PuzzleImage onClick={handleImageClick}>
                    <PuzzleImageThumbnail
                      src={puzzleImage}
                      alt="puzzle"
                    />
                    <ImageOverlay>
                      <ZoomIcon size={20} />
                    </ImageOverlay>
                  </PuzzleImage>
                </ImageContainer>
              )}

              <OptionsContainer>
                {normalizedOptions.map((option, i) => (
                  <Option
                    key={i}
                    selected={selectedOption === option.value}
                    onClick={() => handleOptionSelect(option.value)}
                    disabled={isSubmitted}
                  >
                    <Radio
                      type="radio"
                      checked={selectedOption === option.value}
                      onChange={() => handleOptionSelect(option.value)}
                      disabled={isSubmitted}
                    />
                    <OptionText>{String(option.text || '')}</OptionText>
                  </Option>
                ))}
              </OptionsContainer>

              {
                attemptCount > 0 && (
                  <AttemptInfo>
                    <AttemptCount>
                      Previous attempts: {attemptCount}
                    </AttemptCount>
                  </AttemptInfo>
                )
              }
            </ScrollContainer >
          </Body >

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
              disabled={!selectedOption || isSubmitted}
            >
              {isSubmitted ? 'Submitted' : 'Submit Answer'}
            </Button>
          </ModalFooter>
        </ModalContainer >
      </Overlay >

      {showImageModal && puzzleImage && (
        <ImageModalOverlay onClick={handleImageModalClose}>
          <ImageModalContainer onClick={(e) => e.stopPropagation()}>
            <FullImage src={puzzleImage} alt="Puzzle Full Size" />
            <ImageCloseButton onClick={handleImageModalClose}>
              <X size={24} />
            </ImageCloseButton>
          </ImageModalContainer>
        </ImageModalOverlay>
      )}
    </>
  );
};

export default MultipleChoiceModal;
