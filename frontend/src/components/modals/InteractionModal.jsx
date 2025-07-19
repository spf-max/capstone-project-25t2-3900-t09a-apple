import React, { useState } from "react";
import { X, ZoomIn } from "lucide-react";
import { styled, createGlobalStyle } from "styled-components";
import { marked } from 'marked';

import modalTitleFont from "../../assets/fonts/BungeeTint-Regular.ttf";
import BackgroundImage from "../../assets/clue-background/clueBackground2.png";

marked.setOptions({
  breaks: true,
  gfm: true,
  sanitize: false,
  smartLists: true,
  smartypants: false
});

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
  max-height: 350px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: center;
`;

const ContentTextContainer = styled.div`
  width: 100%;
  flex: 1;
  overflow-y: auto;
  padding-right: 0.5rem;
  margin-bottom: ${props => props.hasImage ? '1rem' : '0'};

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

const ContentText = styled.div`
  font-size: 1.2rem;
  font-weight: bold;
  color: #111;
  margin: 0;
  line-height: 1.5;

  h1, h2, h3, h4, h5, h6 {
    margin: 0.5em 0;
    color: #2c3e50;
  }
  
  p {
    margin: 0.5em 0;
  }
  
  strong {
    font-weight: bold;
  }
  
  em {
    font-style: italic;
  }
  
  ul, ol {
    text-align: left;
    margin: 0.5em 0;
    padding-left: 1.5em;
  }
  
  li {
    margin: 0.25em 0;
  }
  
  a {
    color: #007BFF;
    text-decoration: underline;
  }
  
  code {
    background: rgba(0, 0, 0, 0.1);
    padding: 2px 4px;
    border-radius: 3px;
    font-family: monospace;
  }
  
  pre {
    background: rgba(0, 0, 0, 0.1);
    padding: 1em;
    border-radius: 6px;
    overflow-x: auto;
    text-align: left;
  }
  
  blockquote {
    border-left: 4px solid #007BFF;
    padding-left: 1em;
    margin: 1em 0;
    color: #6c757d;
    font-style: italic;
  }
`;

const ImageContainer = styled.div`
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: auto;
`;

const ContentImage = styled.div`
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

const ContentImageThumbnail = styled.img`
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
  
  ${ContentImage}:hover & {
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

const InteractionModal = ({ show, onHide, interaction }) => {
  const [showImageModal, setShowImageModal] = useState(false);
  const renderMarkdown = (text) => {
    if (!text) return '';
    
    try {
      return marked.parse(text);
    } catch (error) {
      console.error('Markdown parsing error:', error);
      return text.replace(/\n/g, '<br>');
    }
  };

  const handleImageClick = () => {
    setShowImageModal(true);
  };

  const handleImageModalClose = () => {
    setShowImageModal(false);
  };

  if (!show) return null;

  const displayTitle = interaction?.title || 'Interaction';
  const displayContent = interaction?.content || '';
  const displayImage = interaction?.image;

  return (
    <>
      <Overlay onClick={onHide}>
        <ModalContainer onClick={(e) => e.stopPropagation()}>
          <FontStyles />
          <h2 style={{ fontFamily: 'BungeeTint', padding: '20px' }}>
            {displayTitle}
          </h2>
          <CloseButton onClick={onHide}>
            <X size={20} />
          </CloseButton>
          <Body>
            <ContentTextContainer hasImage={!!displayImage}>
              <ContentText 
                dangerouslySetInnerHTML={{ 
                  __html: renderMarkdown(displayContent) 
                }} 
              />
            </ContentTextContainer>
            
            {displayImage && (
              <ImageContainer>
                <ContentImage onClick={handleImageClick}>
                  <ContentImageThumbnail 
                    src={displayImage} 
                    alt="Interaction"
                  />
                  <ImageOverlay>
                    <ZoomIcon size={20} />
                  </ImageOverlay>
                </ContentImage>
              </ImageContainer>
            )}
          </Body>
        </ModalContainer>
      </Overlay>

      {showImageModal && displayImage && (
        <ImageModalOverlay onClick={handleImageModalClose}>
          <ImageModalContainer onClick={(e) => e.stopPropagation()}>
            <FullImage src={displayImage} alt="Interaction Full Size" />
            <ImageCloseButton onClick={handleImageModalClose}>
              <X size={24} />
            </ImageCloseButton>
          </ImageModalContainer>
        </ImageModalOverlay>
      )}
    </>
  );
};

export default InteractionModal;
