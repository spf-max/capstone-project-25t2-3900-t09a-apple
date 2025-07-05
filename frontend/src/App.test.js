import { render, screen } from '@testing-library/react';
import App from './App';

test('renders App component', () => {
  render(<App />);
  // App should render login form initially
  const loginButton = screen.getByRole('button', { name: /Log in/i });
  expect(loginButton).toBeInTheDocument();
});
