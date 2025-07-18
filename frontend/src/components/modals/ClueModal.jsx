import React, { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { styled, createGlobalStyle } from "styled-components";

import modalTitleFont from "../../assets/fonts/BungeeTint-Regular.ttf";
import BackgroundImage from "../../assets/clue-background/clueBackground.png";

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
  background-size: contain;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 500px;
  width: 100%;
  height: 500px;
  color: #000000;
  overflow: hidden;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 1rem;
  right: 1rem;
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
  width: 80%;
  background: rgba(255, 255, 255, 0.85);
  padding: 1rem;
  border-radius: 12px;
  text-align: center;
  min-height: 150px;
  max-height: 300px;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: flex-start;
`;

const ClueTextContainer = styled.div`
  width: 100%;
  max-height: calc(300px - 2rem);
  overflow-y: auto;
  padding-right: 0.5rem;

  &::-webkit-scrollbar {
    width: 8px;
  }
  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.1);
    border-radius: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.2);
    border-radius: 4px;
  }
  &::-webkit-scrollbar-thumb:hover {
    background: rgba(0, 0, 0, 0.3);
  }
`;

const ClueText = styled.p`
  font-size: 1.2rem;
  font-weight: bold;
  color: #111;
  margin: 0;
  white-space: pre-line;
  line-height: 1.5;
`;


const ClueModal = ({ show, onHide, clue }) => {
  const [displayedText, setDisplayedText] = useState("");
  const displayRef = useRef(null);
  const isDisplayingRef = useRef(false);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    if (displayRef.current) {
      clearTimeout(displayRef.current);
      displayRef.current = null;
    }
    isDisplayingRef.current = false;

    if (!show || !clue) {
      setDisplayedText("");
      return;
    }

    setDisplayedText("");
    let index = 0;
    isDisplayingRef.current = true;

    const typeNextChar = () => {
      if (!isDisplayingRef.current) return;
      
      if (index < clue.length) {
        setDisplayedText(clue.substring(0, index + 1));
        index++;
        displayRef.current = setTimeout(typeNextChar, 90);
      } else {
        isDisplayingRef.current = false;
        displayRef.current = null;
      }
    };

    displayRef.current = setTimeout(typeNextChar, 90);

    return () => {
      if (displayRef.current) {
        clearTimeout(displayRef.current);
        displayRef.current = null;
      }
      isDisplayingRef.current = false;
    };
  }, [clue, show]);

  useEffect(() => {
    return () => {
      if (displayRef.current) {
        clearTimeout(displayRef.current);
      }
      isDisplayingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [displayedText]);

  if (!show) return null;

  return (
    <Overlay onClick={onHide}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <FontStyles />
        <h2 style={{ fontFamily: 'BungeeTint', padding: '20px' }}>Clue</h2>
        <CloseButton onClick={onHide}>
          <X size={20} />
        </CloseButton>
        <Body>
          <ClueTextContainer ref={scrollContainerRef}>
            <ClueText>{displayedText}</ClueText>
          </ClueTextContainer>
        </Body>
      </ModalContainer>
    </Overlay>
  );
};

export default ClueModal;
