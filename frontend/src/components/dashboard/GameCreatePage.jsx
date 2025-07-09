// src/pages/CreateGamePage.jsx

import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ArrowRight, HelpCircle, Save } from 'lucide-react';
import styled from 'styled-components';
import api from '../../utils/api';

export default function CreateGamePage({ onBack, onSave, selectedTemplate = null }) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    level: '',
    timeLimit: '',
    description: ''
  });
  const [backgrounds, setBackgrounds] = useState([]);
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [hotspotsByBg, setHotspotsByBg] = useState({});
  const [addingType, setAddingType] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [resizingId, setResizingId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const previewRef = useRef(null);

  useEffect(() => {
    if (selectedTemplate?.preset) {
      setFormData(prev => ({ ...prev, ...selectedTemplate.preset }));
    }
  }, [selectedTemplate]);

  const handleInputChange = (field, value) =>
    setFormData(prev => ({ ...prev, [field]: value }));

  const handleUploadBg = e => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBackgrounds(prev => [...prev, url]);
    setCurrentBgIndex(backgrounds.length);
  };

  const prevBg = () => setCurrentBgIndex(i => Math.max(0, i - 1));
  const nextBg = () =>
    setCurrentBgIndex(i => Math.min(backgrounds.length - 1, i + 1));

  const hotspots = hotspotsByBg[currentBgIndex] || [];

  const addHotspot = type => setAddingType(type);

  const handlePreviewClick = e => {
    if (!addingType || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - 12;
    const y = e.clientY - rect.top - 12;
    const newHs = { id: Date.now(), x, y, width: 24, height: 24, type: addingType };
    setHotspotsByBg(prev => ({
      ...prev,
      [currentBgIndex]: [...(prev[currentBgIndex] || []), newHs]
    }));
    setAddingType(null);
    setSelectedHotspot(newHs.id);
  };

  const startDrag = (e, h) => {
    e.stopPropagation();
    setDraggingId(h.id);
    const rect = previewRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - (rect.left + h.x),
      y: e.clientY - (rect.top + h.y)
    });
    setSelectedHotspot(h.id);
  };

  const startResize = (e, h) => {
    e.stopPropagation();
    setResizingId(h.id);
    setResizeStart({ x: e.clientX, y: e.clientY, width: h.width, height: h.height });
    setSelectedHotspot(h.id);
  };

  const onMouseMove = e => {
    const rect = previewRef.current.getBoundingClientRect();
    if (draggingId) {
      const x = e.clientX - rect.left - dragOffset.x;
      const y = e.clientY - rect.top - dragOffset.y;
      setHotspotsByBg(prev => ({
        ...prev,
        [currentBgIndex]: prev[currentBgIndex].map(h =>
          h.id === draggingId
            ? { ...h, x: Math.max(0, x), y: Math.max(0, y) }
            : h
        )
      }));
    } else if (resizingId) {
      const dx = e.clientX - resizeStart.x;
      const dy = e.clientY - resizeStart.y;
      setHotspotsByBg(prev => ({
        ...prev,
        [currentBgIndex]: prev[currentBgIndex].map(h =>
          h.id === resizingId
            ? {
                ...h,
                width: Math.max(16, resizeStart.width + dx),
                height: Math.max(16, resizeStart.height + dy)
              }
            : h
        )
      }));
    }
  };

  const onMouseUp = () => {
    setDraggingId(null);
    setResizingId(null);
  };

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Delete' && selectedHotspot) {
        setHotspotsByBg(prev => ({
          ...prev,
          [currentBgIndex]: prev[currentBgIndex].filter(
            h => h.id !== selectedHotspot
          )
        }));
        setSelectedHotspot(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedHotspot, currentBgIndex]);

  const handleSave = async () => {
    const { title, category, level, timeLimit, description } = formData;
    if (!title || !category || !level || !timeLimit || !description) {
      return alert('Please fill in all fields');
    }

    
    const payload = {
      name: title,
      description,
      is_active: true,
      category,
      level,
      time_limit: parseInt(timeLimit, 10),
      backgrounds,
      hotspots_by_bg: hotspotsByBg
    };

    try {
      
      const newRoom = await api.createRoom(payload);
      onSave && onSave(newRoom);
    } catch (err) {
      alert(`Create failed: ${err.message}`);
    }
  };

  return (
    <Container>
      <Header>
        <BackBtn onClick={onBack}>
          <ArrowLeft /> Back
        </BackBtn>
        <Title>Create New Game</Title>
      </Header>
      <Form>
        {/* Game Information */}
        <Section>
          <SectionTitle>Game Information</SectionTitle>
          <FormGrid>
            <FormGroup>
              <FormLabel>Game Title</FormLabel>
              <FormInput
                value={formData.title}
                onChange={e => handleInputChange('title', e.target.value)}
                placeholder="Enter game title"
              />
            </FormGroup>
            <FormGroup>
              <FormLabel>Category</FormLabel>
              <FormSelect
                value={formData.category}
                onChange={e => handleInputChange('category', e.target.value)}
              >
                <option value="">Select</option>
                <option>Chemistry</option>
                <option>Statistics</option>
              </FormSelect>
            </FormGroup>
            <FormGroup>
              <FormLabel>Difficulty Level</FormLabel>
              <FormSelect
                value={formData.level}
                onChange={e => handleInputChange('level', e.target.value)}
              >
                <option value="">Select</option>
                <option>⭐ Easy</option>
                <option>⭐⭐ Medium</option>
                <option>⭐⭐⭐ Hard</option>
              </FormSelect>
            </FormGroup>
            <FormGroup>
              <FormLabel>Time Limit (minutes)</FormLabel>
              <FormInput
                type="number"
                value={formData.timeLimit}
                onChange={e => handleInputChange('timeLimit', e.target.value)}
                placeholder="30"
              />
            </FormGroup>
          </FormGrid>
        </Section>

        {/* Background & Hotspots */}
        <Section>
          <SectionTitle>Background & Hotspots</SectionTitle>
          <BgNav>
            <NavBtn onClick={prevBg} disabled={currentBgIndex === 0}>
              <ArrowLeft />
            </NavBtn>
            <Label>
              {backgrounds.length
                ? `${currentBgIndex + 1}/${backgrounds.length}`
                : '0/0'}
            </Label>
            <NavBtn
              onClick={nextBg}
              disabled={currentBgIndex === backgrounds.length - 1}
            >
              <ArrowRight />
            </NavBtn>
          </BgNav>
          <ToolBtns>
            <ToolBtn onClick={() => addHotspot('navigateLeft')}>
              <ArrowLeft />
            </ToolBtn>
            <ToolBtn onClick={() => addHotspot('navigateRight')}>
              <ArrowRight />
            </ToolBtn>
            <ToolBtn onClick={() => addHotspot('question')}>
              <HelpCircle />
            </ToolBtn>
          </ToolBtns>
          <UploadRow>
            <input type="file" accept="image/*" onChange={handleUploadBg} />
          </UploadRow>
          <Preview
            ref={previewRef}
            onClick={handlePreviewClick}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
          >
            {backgrounds[currentBgIndex] && (
              <BgImage
                src={backgrounds[currentBgIndex]}
                alt="Background"
              />
            )}
            {hotspots.map(h => (
              <HotspotContainer
                key={h.id}
                style={{ left: h.x, top: h.y, width: h.width, height: h.height }}
                className={h.id === selectedHotspot ? 'selected' : ''}
                onMouseDown={e => startDrag(e, h)}
              >
                {h.type === 'navigateLeft' && (
                  <ArrowLeft size={h.width * 0.8} />
                )}
                {h.type === 'navigateRight' && (
                  <ArrowRight size={h.width * 0.8} />
                )}
                {h.type === 'question' && <CircleIcon />}
                <ResizeHandle onMouseDown={e => startResize(e, h)} />
              </HotspotContainer>
            ))}
          </Preview>
        </Section>

        {/* Game Description */}
        <Section>
          <SectionTitle>Game Description</SectionTitle>
          <Textarea
            rows={4}
            value={formData.description}
            onChange={e => handleInputChange('description', e.target.value)}
            placeholder="Describe your escape room game..."
          />
        </Section>

        <Actions>
          <SaveBtn onClick={handleSave}>
            <Save /> Continue
          </SaveBtn>
          <CancelBtn onClick={onBack}>Cancel</CancelBtn>
        </Actions>
      </Form>
    </Container>
  );
}

// Styled Components
const CircleIcon = styled.div`
  width: 100%;
  height: 100%;
  background: rgba(255,200,0,0.7);
  border: 2px solid red;
  border-radius: 50%;
`;
const Container = styled.div`padding:20px;`;
const Header = styled.div`
  display:flex;align-items:center;gap:16px;margin-bottom:24px;
`;
const BackBtn = styled.button`
  display:flex;align-items:center;gap:4px;border:none;background:none;cursor:pointer;
`;
const Title = styled.h1`font-size:24px;margin:0;`;
const Form = styled.div``;
const Section = styled.div`margin-bottom:24px;`;
const SectionTitle = styled.h3`
  margin-bottom:12px;color:#2c3e50;
`;
const FormGrid = styled.div`
  display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;
`;
const FormGroup = styled.div`
  display:flex;flex-direction:column;gap:8px;
`;
const FormLabel = styled.label`
  font-size:14px;font-weight:500;
`;
const FormInput = styled.input`
  padding:8px;border:1px solid #ccc;border-radius:4px;
`;
const FormSelect = styled.select`
  padding:8px;border:1px solid #ccc;border-radius:4px;
`;
const BgNav = styled.div`
  display:flex;align-items:center;gap:8px;margin-bottom:8px;
`;
const NavBtn = styled.button`
  padding:4px;border:1px solid #ccc;background:#fff;cursor:pointer;
`;
const Label = styled.span`font-size:14px;`;
const ToolBtns = styled.div`display:flex;gap:8px;margin-bottom:8px;`;
const ToolBtn = styled.button`
  width:32px;height:32px;
  display:flex;align-items:center;justify-content:center;
  border:1px solid #ccc;background:#f9f9f9;cursor:pointer;
`;
const UploadRow = styled.div`margin-bottom:8px;`;
const Preview = styled.div`
  position:relative;border:1px dashed #ccc;padding:8px;
  min-height:200px;overflow:hidden;
`;
const BgImage = styled.img`width:100%;display:block;`;
const HotspotContainer = styled.div`
  position:absolute;display:flex;align-items:center;justify-content:center;
  cursor:move;user-select:none;
  &.selected { outline:2px solid #3498db; }
`;
const ResizeHandle = styled.div`
  position:absolute;right:0;bottom:0;width:10px;height:10px;
  background:#3498db;cursor:se-resize;
`;
const Textarea = styled.textarea`
  width:100%;padding:8px;border:1px solid #ccc;border-radius:4px;resize:vertical;
`;
const Actions = styled.div`
  display:flex;justify-content:flex-end;gap:12px;
`;
const SaveBtn = styled.button`
  display:flex;align-items:center;gap:4px;
  padding:8px 16px;background:#3498db;color:#fff;
  border:none;border-radius:4px;cursor:pointer;
`;
const CancelBtn = styled.button`
  padding:8px 16px;background:#ccc;color:#333;
  border:none;border-radius:4px;cursor:pointer;
`;
