import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';

// Mock CSS import
jest.mock('./VisualFeedback.css', () => {});

import VisualFeedback, {
  ParticleEffect,
  RippleEffect,
  HoverGlow,
  ProgressIndicator,
  FloatingText,
  InteractiveHighlight,
  SoundWaveEffect
} from './VisualFeedback';

describe('VisualFeedback', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('ParticleEffect', () => {
    test('renders nothing when not active', () => {
      const { container } = render(
        <ParticleEffect x={100} y={50} isActive={false} />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('renders particles when active', () => {
      const { container } = render(
        <ParticleEffect x={100} y={50} isActive={true} type="success" />
      );
      
      expect(container.querySelector('.particle-container')).toBeInTheDocument();
      
      // Should create 12 particles
      const particles = container.querySelectorAll('.particle');
      expect(particles).toHaveLength(12);
      
      // Check particle type class
      particles.forEach(particle => {
        expect(particle).toHaveClass('particle-success');
      });
    });

    test('calls onComplete after timer', () => {
      const mockOnComplete = jest.fn();
      
      render(
        <ParticleEffect x={100} y={50} isActive={true} onComplete={mockOnComplete} />
      );
      
      expect(mockOnComplete).not.toHaveBeenCalled();
      
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      
      expect(mockOnComplete).toHaveBeenCalledTimes(1);
    });

    test('applies correct positioning and styling', () => {
      const { container } = render(
        <ParticleEffect x={100} y={50} isActive={true} />
      );
      
      const particles = container.querySelectorAll('.particle');
      particles.forEach(particle => {
        expect(particle.style.left).toBe('100px');
        expect(particle.style.top).toBe('50px');
        expect(particle.style.getPropertyValue('--angle')).toMatch(/^\d+\.?\d*rad$/);
        expect(particle.style.getPropertyValue('--speed')).toMatch(/^\d+\.?\d*$/);
      });
    });
  });

  describe('RippleEffect', () => {
    test('renders nothing when not active', () => {
      const { container } = render(
        <RippleEffect x={100} y={50} isActive={false} />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('renders ripple effect when active', () => {
      const { container } = render(
        <RippleEffect x={100} y={50} isActive={true} color="#ff0000" />
      );
      
      const ripple = container.querySelector('.ripple-effect');
      expect(ripple).toBeInTheDocument();
      expect(ripple.querySelector('.ripple-circle')).toBeInTheDocument();
      
      // Check positioning (centered around click point)
      expect(ripple.style.left).toBe('70px'); // x - 30
      expect(ripple.style.top).toBe('20px'); // y - 30
      expect(ripple.style.getPropertyValue('--ripple-color')).toBe('#ff0000');
    });

    test('uses default color when not specified', () => {
      const { container } = render(
        <RippleEffect x={100} y={50} isActive={true} />
      );
      
      const ripple = container.querySelector('.ripple-effect');
      expect(ripple.style.getPropertyValue('--ripple-color')).toBe('#667eea');
    });
  });

  describe('HoverGlow', () => {
    test('renders children without glow initially', () => {
      render(
        <HoverGlow>
          <div>Test Content</div>
        </HoverGlow>
      );
      
      expect(screen.getByText('Test Content')).toBeInTheDocument();
      
      const glowContainer = screen.getByText('Test Content').parentElement;
      expect(glowContainer).toHaveClass('hover-glow');
      expect(glowContainer).toHaveClass('hover-glow-medium');
      expect(glowContainer).not.toHaveClass('glowing');
    });

    test('activates glow on mouse enter and removes on mouse leave', () => {
      render(
        <HoverGlow glowColor="#00ff00" intensity="high">
          <div>Test Content</div>
        </HoverGlow>
      );
      
      const glowContainer = screen.getByText('Test Content').parentElement;
      
      // Check initial state and custom properties
      expect(glowContainer).toHaveClass('hover-glow-high');
      expect(glowContainer.style.getPropertyValue('--glow-color')).toBe('#00ff00');
      
      // Mouse enter should activate glow
      fireEvent.mouseEnter(glowContainer);
      expect(glowContainer).toHaveClass('glowing');
      
      // Mouse leave should deactivate glow
      fireEvent.mouseLeave(glowContainer);
      expect(glowContainer).not.toHaveClass('glowing');
    });
  });

  describe('ProgressIndicator', () => {
    test('renders nothing when not active', () => {
      const { container } = render(
        <ProgressIndicator progress={50} isActive={false} />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('renders circular progress indicator', () => {
      const { container } = render(
        <ProgressIndicator 
          progress={75} 
          isActive={true} 
          type="circular" 
          size="large"
          color="#ff0000"
        />
      );
      
      const indicator = container.querySelector('.progress-indicator');
      expect(indicator).toHaveClass('progress-circular', 'progress-large');
      
      const svg = indicator.querySelector('.progress-circle');
      expect(svg).toBeInTheDocument();
      
      const progressFill = svg.querySelector('.progress-fill');
      expect(progressFill).toHaveAttribute('stroke', '#ff0000');
      expect(progressFill).toHaveAttribute('stroke-dasharray', '75, 100');
      
      expect(screen.getByText('75%')).toBeInTheDocument();
    });

    test('renders linear progress indicator', () => {
      const { container } = render(
        <ProgressIndicator 
          progress={60} 
          isActive={true} 
          type="linear"
          color="#00ff00"
        />
      );
      
      const indicator = container.querySelector('.progress-indicator');
      expect(indicator).toHaveClass('progress-linear');
      
      const progressBar = indicator.querySelector('.progress-bar');
      expect(progressBar).toBeInTheDocument();
      
      const progressFill = progressBar.querySelector('.progress-fill-linear');
      expect(progressFill.style.width).toBe('60%');
      expect(progressFill.style.backgroundColor).toBe('rgb(0, 255, 0)'); // Browser converts hex to rgb
      
      expect(screen.getByText('60%')).toBeInTheDocument();
    });
  });

  describe('FloatingText', () => {
    test('renders nothing when not active', () => {
      const { container } = render(
        <FloatingText text="Test Message" x={100} y={50} isActive={false} />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('renders floating text when active', () => {
      const { container } = render(
        <FloatingText 
          text="Success!" 
          x={100} 
          y={50} 
          type="success" 
          isActive={true}
          duration={3000}
        />
      );
      
      const floatingText = container.querySelector('.floating-text');
      expect(floatingText).toBeInTheDocument();
      expect(floatingText).toHaveClass('floating-text-success');
      expect(floatingText).toHaveTextContent('Success!');
      
      // Check positioning
      expect(floatingText.style.left).toBe('100px');
      expect(floatingText.style.top).toBe('50px');
      expect(floatingText.style.getPropertyValue('--duration')).toBe('3000ms');
    });

    test('calls onComplete after duration', () => {
      const mockOnComplete = jest.fn();
      
      render(
        <FloatingText 
          text="Test" 
          x={100} 
          y={50} 
          isActive={true}
          duration={1500}
          onComplete={mockOnComplete}
        />
      );
      
      expect(mockOnComplete).not.toHaveBeenCalled();
      
      act(() => {
        jest.advanceTimersByTime(1500);
      });
      
      expect(mockOnComplete).toHaveBeenCalledTimes(1);
    });
  });

  describe('InteractiveHighlight', () => {
    test('renders children without highlight initially', () => {
      render(
        <InteractiveHighlight>
          <div>Highlighted Content</div>
        </InteractiveHighlight>
      );
      
      expect(screen.getByText('Highlighted Content')).toBeInTheDocument();
      
      const highlightContainer = screen.getByText('Highlighted Content').parentElement;
      expect(highlightContainer).toHaveClass('interactive-highlight');
      expect(highlightContainer).toHaveClass('pulse-normal');
      expect(highlightContainer).not.toHaveClass('highlighted');
    });

    test('shows highlight when isHighlighted is true', () => {
      render(
        <InteractiveHighlight 
          isHighlighted={true}
          pulseColor="#ff00ff"
          pulseSpeed="fast"
        >
          <div>Highlighted Content</div>
        </InteractiveHighlight>
      );
      
      const highlightContainer = screen.getByText('Highlighted Content').parentElement;
      expect(highlightContainer).toHaveClass('highlighted', 'pulse-fast');
      expect(highlightContainer.style.getPropertyValue('--pulse-color')).toBe('#ff00ff');
      
      const overlay = highlightContainer.querySelector('.highlight-overlay');
      expect(overlay).toBeInTheDocument();
    });
  });

  describe('SoundWaveEffect', () => {
    test('renders nothing when not active', () => {
      const { container } = render(
        <SoundWaveEffect isActive={false} />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('renders sound wave bars when active', () => {
      const { container } = render(
        <SoundWaveEffect isActive={true} intensity="high" />
      );
      
      const soundWave = container.querySelector('.sound-wave');
      expect(soundWave).toHaveClass('sound-wave-high');
      
      const waveBars = soundWave.querySelectorAll('.wave-bar');
      expect(waveBars).toHaveLength(5);
      
      // Check that each bar has a different delay
      waveBars.forEach((bar, index) => {
        expect(bar.style.getPropertyValue('--delay')).toBe(`${index * 0.1}s`);
      });
    });
  });

  describe('Main VisualFeedback Component', () => {
    test('renders correct component based on type', () => {
      const { container, rerender } = render(
        <VisualFeedback 
          type="particle" 
          isActive={true} 
          position={{ x: 100, y: 50 }}
          config={{ type: 'success' }}
        />
      );
      
      expect(container.querySelector('.particle-container')).toBeInTheDocument();
      
      // Test different type
      rerender(
        <VisualFeedback 
          type="ripple" 
          isActive={true} 
          position={{ x: 200, y: 100 }}
          config={{ color: '#00ff00' }}
        />
      );
      
      expect(container.querySelector('.ripple-effect')).toBeInTheDocument();
    });

    test('returns null for unknown type', () => {
      const { container } = render(
        <VisualFeedback 
          type="unknown" 
          isActive={true} 
          position={{ x: 100, y: 50 }}
        />
      );
      
      expect(container.firstChild).toBeNull();
    });

    test('passes config props to child component', () => {
      const mockOnComplete = jest.fn();
      
      render(
        <VisualFeedback 
          type="floating" 
          isActive={true} 
          position={{ x: 150, y: 75 }}
          config={{ 
            text: 'Custom Message',
            type: 'error',
            duration: 2500
          }}
          onComplete={mockOnComplete}
        />
      );
      
      const floatingText = document.querySelector('.floating-text');
      expect(floatingText).toHaveClass('floating-text-error');
      expect(floatingText).toHaveTextContent('Custom Message');
      expect(floatingText.style.getPropertyValue('--duration')).toBe('2500ms');
      
      act(() => {
        jest.advanceTimersByTime(2500);
      });
      
      expect(mockOnComplete).toHaveBeenCalledTimes(1);
    });

    test('handles progress type correctly', () => {
      const { container } = render(
        <VisualFeedback 
          type="progress" 
          isActive={true} 
          config={{ 
            progress: 85,
            type: 'linear',
            size: 'small',
            color: '#purple'
          }}
        />
      );
      
      const progressIndicator = container.querySelector('.progress-indicator');
      expect(progressIndicator).toHaveClass('progress-linear', 'progress-small');
      expect(screen.getByText('85%')).toBeInTheDocument();
    });

    test('handles soundwave type correctly', () => {
      const { container } = render(
        <VisualFeedback 
          type="soundwave" 
          isActive={true} 
          config={{ intensity: 'low' }}
        />
      );
      
      const soundWave = container.querySelector('.sound-wave');
      expect(soundWave).toHaveClass('sound-wave-low');
      expect(soundWave.querySelectorAll('.wave-bar')).toHaveLength(5);
    });
  });
});