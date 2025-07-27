import React from 'react';
import { ArrowLeft, Zap, Sparkles, SquarePen } from 'lucide-react';
import styled from 'styled-components';

const EditorCard = styled.div`
  background: rgba(255, 255, 255, 0.95);
  border-radius: 24px;
  margin: 30px;
  padding: 40px;
  backdrop-filter: blur(10px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  max-width: 900px;
  width: 100%;
  position: relative;
  overflow: hidden;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 50px;
  position: relative;
  z-index: 1;
`;

const BackToGameListButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background-color: #ecf0f1;
  border: none;
  border-radius: 8px;
  color: #2c3e50;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s ease;

  &:hover {
    background-color: #d5dbdb;
    color: #1e2d3d;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
`;

const Title = styled.h1`
  color: #2c3e50;
  font-size: 32px;
  font-weight: 700;
  margin: 0;
`;

const TemplatesContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  position: relative;
  z-index: 1;
`;

const TemplateCard = styled.div`
  background: rgba(255, 255, 255, 0.8);
  border: 2px solid rgba(116, 185, 255, 0.2);
  border-radius: 16px;
  padding: 30px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
`;

const TemplateHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
`;

const TemplateIcon = styled.div`
  width: 50px;
  height: 50px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
  
  &.template1 {
    background: #aaa2c4;
  }
  
  &.template2 {
    background: #5980d4;
  }
  
  &.custom {
    background: #d9de8c;
  }
`;

const TemplateTitle = styled.h3`
  color: #2c3e50;
  font-size: 24px;
  font-weight: 600;
  margin: 0;
`;

const TemplateDescription = styled.p`
  color: #7f8c8d;
  font-size: 14px;
  margin: 0 0 15px 0;
  line-height: 1.5;
`;

const GameTemplateSelector = ({ onBack, onSelectTemplate }) => {
    const templates = [
        {
            id: 'template1',
            title: 'Template 1',
            description: 'This is template1.',
            icon: <Zap />,
            preset: {
                category: 'chemistry',
                level: 'Medium',
                time_limit: '45',
                description: 'This is template1.'
            }
        },
        {
            id: 'template2',
            title: 'Template 2',
            description: 'This is template2',
            icon: <Sparkles />,
            preset: {
                category: 'statistics',
                level: 'Hard',
                time_limit: '60',
                description: 'This is template2.'
            }
        },
        {
            id: 'custom',
            title: 'Custom',
            description: 'Create your own escape room.',
            icon: <SquarePen />,
            preset: {
                category: '',
                level: '',
                time_limit: '',
                description: ''
            }
        }
    ];

    const handleTemplateSelect = (template) => {
        onSelectTemplate(template);
    };

    return (
        <EditorCard>
            <Header>
                <BackToGameListButton onClick={onBack}>
                    <ArrowLeft size={20} />
                    Back to Games
                </BackToGameListButton>
                <Title>Game Editor</Title>
            </Header>

            <TemplatesContainer>
                {templates.map((template) => (
                    <TemplateCard
                        key={template.id}
                        onClick={() => handleTemplateSelect(template)}
                    >
                        <TemplateHeader>
                            <TemplateIcon className={template.id}>
                                {template.icon}
                            </TemplateIcon>
                            <TemplateTitle>{template.title}</TemplateTitle>
                        </TemplateHeader>

                        <TemplateDescription>
                            {template.description}
                        </TemplateDescription>
                    </TemplateCard>
                ))}
            </TemplatesContainer>
        </EditorCard>
    );
};

export default GameTemplateSelector;
