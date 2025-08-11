import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

// Mock CSS import
jest.mock('./HotspotSystem.css', () => {});

import HotspotSystem from './HotspotSystem';

describe('HotspotSystem', () => {
  const mockImageUrl = 'https://example.com/test-image.jpg';
  const mockHotspots = [
    {
      id: 'hotspot1',
      x: 25,
      y: 30,
      width: 5,
      height: 5,
      type: 'interactive',
      name: 'Test Hotspot 1',
      tooltip: 'Click to interact'
    },
    {
      id: 'hotspot2',
      x: 60,
      y: 70,
      width: 4,
      height: 4,
      type: 'navigation',
      name: 'Navigation Hotspot',
      tooltip: 'Go to next scene',
      discovered: true
    },
    {
      id: 'hotspot3',
      x: 80,
      y: 20,
      type: 'clue'
    }
  ];

  let mockOnHotspotClick;

  beforeEach(() => {
    mockOnHotspotClick = jest.fn();
    jest.clearAllMocks();
  });

  test('renders with image and loading state', () => {
    render(<HotspotSystem imageUrl={mockImageUrl} />);
    
    expect(screen.getByAltText('Game scene')).toBeInTheDocument();
    expect(screen.getByText('Loading scene...')).toBeInTheDocument();
    expect(document.querySelector('.loading-spinner')).toBeInTheDocument();
  });

  test('renders with custom alt text', () => {
    render(<HotspotSystem imageUrl={mockImageUrl} alt="Custom scene" />);
    
    expect(screen.getByAltText('Custom scene')).toBeInTheDocument();
  });

  test('applies custom className', () => {
    render(<HotspotSystem imageUrl={mockImageUrl} className="custom-class" />);
    
    expect(document.querySelector('.hotspot-container')).toHaveClass('custom-class');
  });

  test('shows hotspots after image loads', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
        onHotspotClick={mockOnHotspotClick}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    // Simulate image load
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    // Check hotspots are rendered
    expect(screen.getByTitle('Click to interact')).toBeInTheDocument();
    expect(screen.getByTitle('Go to next scene')).toBeInTheDocument();
    expect(document.querySelectorAll('.hotspot')).toHaveLength(3);
  });

  test('handles hotspot click correctly', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
        onHotspotClick={mockOnHotspotClick}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot = screen.getByTitle('Click to interact');
    fireEvent.click(hotspot);
    
    expect(mockOnHotspotClick).toHaveBeenCalledTimes(1);
    expect(mockOnHotspotClick).toHaveBeenCalledWith(
      mockHotspots[0],
      expect.any(Object)
    );
  });

  test('handles keyboard interaction on hotspots', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
        onHotspotClick={mockOnHotspotClick}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot = screen.getByTitle('Click to interact');
    
    // Test Enter key
    fireEvent.keyDown(hotspot, { key: 'Enter' });
    expect(mockOnHotspotClick).toHaveBeenCalledTimes(1);
    
    // Test Space key
    fireEvent.keyDown(hotspot, { key: ' ' });
    expect(mockOnHotspotClick).toHaveBeenCalledTimes(2);
    
    // Test other keys (should not trigger)
    fireEvent.keyDown(hotspot, { key: 'Tab' });
    expect(mockOnHotspotClick).toHaveBeenCalledTimes(2);
  });

  test('applies correct hotspot positioning styles', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot1 = screen.getByTitle('Click to interact');
    expect(hotspot1).toHaveStyle({
      left: '25%',
      top: '30%',
      width: '5%',
      height: '5%'
    });
  });

  test('applies default dimensions when not specified', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot3 = document.querySelectorAll('.hotspot')[2];
    expect(hotspot3).toHaveStyle({
      left: '80%',
      top: '20%',
      width: '3%', // default
      height: '3%' // default
    });
  });

  test('displays correct hotspot types and classes', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspots = document.querySelectorAll('.hotspot');
    
    // Interactive hotspot
    expect(hotspots[0]).toHaveClass('interactive');
    
    // Navigation hotspot
    expect(hotspots[1]).toHaveClass('navigation', 'discovered');
    expect(hotspots[1].querySelector('.navigation-arrow')).toBeInTheDocument();
    
    // Clue hotspot
    expect(hotspots[2]).toHaveClass('clue');
  });

  test('shows and hides tooltips on hover', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot = screen.getByTitle('Click to interact');
    
    // Hover
    fireEvent.mouseEnter(hotspot);
    expect(hotspot).toHaveClass('hovered');
    expect(document.querySelector('.hotspot-tooltip')).toBeInTheDocument();
    
    // Unhover
    fireEvent.mouseLeave(hotspot);
    expect(hotspot).not.toHaveClass('hovered');
    expect(document.querySelector('.hotspot-tooltip')).not.toBeInTheDocument();
  });

  test('applies clicked visual feedback', async () => {
    jest.useFakeTimers();
    
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
        onHotspotClick={mockOnHotspotClick}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot = screen.getByTitle('Click to interact');
    
    fireEvent.click(hotspot);
    expect(hotspot).toHaveClass('clicked');
    
    // Fast forward timer
    act(() => {
      jest.advanceTimersByTime(300);
    });
    
    expect(hotspot).not.toHaveClass('clicked');
    
    jest.useRealTimers();
  });

  test('handles image load error gracefully', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.error(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    expect(consoleSpy).toHaveBeenCalledWith(
      '🚨 Image failed to load:',
      mockImageUrl,
      expect.any(Object)
    );
    
    consoleSpy.mockRestore();
  });

  test('handles blob URL error with specific warning', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const blobUrl = 'blob:http://localhost:3000/test-blob-id';
    
    render(
      <HotspotSystem 
        imageUrl={blobUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.error(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    expect(consoleSpy).toHaveBeenCalledWith(
      '🚨 Image failed to load:',
      blobUrl,
      expect.any(Object)
    );
    expect(consoleSpy).toHaveBeenCalledWith(
      '🚨 Blob URL might be expired or invalid'
    );
    
    consoleSpy.mockRestore();
  });

  test('renders without hotspots', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={[]}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    expect(document.querySelectorAll('.hotspot')).toHaveLength(0);
  });

  test('handles window resize event', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    // Simulate window resize
    act(() => {
      fireEvent.resize(window);
    });
    
    // Component should still be functional after resize
    expect(screen.getByAltText('Game scene')).toBeInTheDocument();
  });

  test('handles image URL changes correctly', async () => {
    const { rerender } = render(
      <HotspotSystem imageUrl={mockImageUrl} hotspots={mockHotspots} />
    );
    
    let image = screen.getByAltText('Game scene');
    expect(image).toHaveAttribute('src', mockImageUrl);
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    // Change image URL
    const newImageUrl = "https://example.com/new-image.jpg";
    rerender(
      <HotspotSystem imageUrl={newImageUrl} hotspots={mockHotspots} />
    );
    
    // Verify new image URL is set
    image = screen.getByAltText('Game scene');
    expect(image).toHaveAttribute('src', newImageUrl);
  });

  test('includes proper accessibility attributes', async () => {
    render(
      <HotspotSystem 
        imageUrl={mockImageUrl} 
        hotspots={mockHotspots}
      />
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspots = document.querySelectorAll('.hotspot');
    
    hotspots.forEach(hotspot => {
      expect(hotspot).toHaveAttribute('role', 'button');
      expect(hotspot).toHaveAttribute('tabIndex', '0');
    });
  });

  test('prevents event propagation on hotspot click', async () => {
    const containerClickSpy = jest.fn();
    
    render(
      <div onClick={containerClickSpy}>
        <HotspotSystem 
          imageUrl={mockImageUrl} 
          hotspots={mockHotspots}
          onHotspotClick={mockOnHotspotClick}
        />
      </div>
    );
    
    const image = screen.getByAltText('Game scene');
    
    act(() => {
      fireEvent.load(image);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Loading scene...')).not.toBeInTheDocument();
    });
    
    const hotspot = screen.getByTitle('Click to interact');
    fireEvent.click(hotspot);
    
    expect(mockOnHotspotClick).toHaveBeenCalledTimes(1);
    expect(containerClickSpy).not.toHaveBeenCalled();
  });
});