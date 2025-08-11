import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';

import NavigationTransition, { SceneTransition, LoadingTransition } from './NavigationTransition';
jest.mock('./NavigationTransition.css', () => ({}));

// set fake timer
jest.useFakeTimers();

describe('NavigationTransition', () => {
  test('display inside content successfully', () => {
    render(<NavigationTransition><div>game content</div></NavigationTransition>);
    expect(screen.getByText('game content')).toBeInTheDocument();
  });

  test('onTransitionComplete is not provided', () => {
    const { rerender } = render(<NavigationTransition />);
    rerender(<NavigationTransition isTransitioning />);

    act(() => {
      jest.runAllTimers();
    });
  });

  test('display the current scene', () => {
    render(<SceneTransition currentScene={<div>Scene 1</div>} />);
    const pageContainer = screen.getByText('Scene 1').parentElement;
    
    expect(screen.getByText('Scene 1')).toBeInTheDocument();
    expect(pageContainer).toHaveClass('scene-stable');
  });

  test('transition from current scene to next scene', () => {
    const onComplete = jest.fn();
    const { rerender } = render(
      <SceneTransition currentScene={<div>Scene 1</div>} isTransitioning={false} onComplete={onComplete} />
    );

    rerender(
      <SceneTransition
        currentScene={<div>Scene 1</div>}
        nextScene={<div>Scene 2</div>}
        isTransitioning={true}
        onComplete={onComplete}
      />
    );

    const pageContainer = screen.getByText('Scene 1').parentElement;

    expect(pageContainer).toHaveClass('scene-out');
    expect(screen.getByText('Scene 1')).toBeInTheDocument();
    expect(screen.queryByText('Scene 2')).not.toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(screen.queryByText('Scene 1')).not.toBeInTheDocument();
    expect(screen.getByText('Scene 2')).toBeInTheDocument();
    expect(screen.getByText('Scene 2').parentElement).toHaveClass('scene-in');

    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(screen.getByText('Scene 2').parentElement).toHaveClass('scene-stable');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('apply classes for different props', () => {
    const { rerender } = render(
      <SceneTransition
        currentScene={<div>Scene 1</div>}
        transitionType="fade"
        direction="left"
      />
    );
    
    rerender(
      <SceneTransition
        currentScene={<div>Scene 1</div>}
        nextScene={<div>Scene 2</div>}
        isTransitioning={true}
        transitionType="fade"
        direction="left"
      />
    );

    const pageContainer = screen.getByText('Scene 1').parentElement;
    expect(pageContainer).toHaveClass('transition-fade', 'direction-left');
  });
  
  test('if there is no nextScene', () => {
    const { rerender } = render(<SceneTransition currentScene={<div>Scene 1</div>} />);
    rerender(<SceneTransition currentScene={<div>Scene 1</div>} isTransitioning={true} nextScene={null} />);
    
    const pageContainer = screen.getByText('Scene 1').parentElement;
    expect(pageContainer).toHaveClass('scene-stable');
    expect(pageContainer).not.toHaveClass('scene-out');
  });

  test('no overlay when not loading', () => {
    render(<LoadingTransition isLoading={false}><div>Game Content</div></LoadingTransition>);

    const pageContainer = screen.getByText('Game Content').closest('.loading-transition');
    
    expect(pageContainer).toHaveClass('loaded');
    expect(screen.getByText('Game Content')).toBeInTheDocument();
    expect(screen.queryByText('Unlocking the next mystery...')).not.toBeInTheDocument();
  });

  test('render loading overlay when loading', () => {
    render(<LoadingTransition isLoading={true}><div>Game Content</div></LoadingTransition>);

    const pageContainer = screen.getByText('Game Content').closest('.loading-transition');
    
    expect(pageContainer).toHaveClass('loading');
    expect(screen.getByText('Game Content')).toBeInTheDocument();

    const loadingText = screen.getByText('UNLOCKING THE NEXT MYSTERY...');
    expect(loadingText).toBeInTheDocument();
  });

  test('render loading overlay with custom text', () => {
    render(
      <LoadingTransition isLoading={true} loadingText="Loading...">
        <div>Game Content</div>
      </LoadingTransition>
    );

    const loadingText = screen.getByText('LOADING...');
    expect(loadingText).toBeInTheDocument();
  });
});
