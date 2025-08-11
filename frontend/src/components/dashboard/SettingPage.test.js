import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('react-toastify', () => {
  const toast = {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  };
  return {
    __esModule: true,
    toast,
    ToastContainer: (props) => <div data-testid="toast-container" {...props} />,
  };
});
const { toast } = jest.requireMock('react-toastify');

// mock useAuth
jest.mock('../../contexts/AuthContext', () => {
  const useAuth = jest.fn();
  return { __esModule: true, useAuth };
});
const { useAuth } = jest.requireMock('../../contexts/AuthContext');

// mock boring-avatars
jest.mock('boring-avatars', () => ({
  __esModule: true,
  default: () => <div data-testid="boring-avatar" />,
}));

// mock UploadAvatarModal
jest.mock('../modals/UploadAvatarModal', () => {
  const Mock = ({ show, onHide, onUpload, title }) => {
    if (!show) return null;
    return (
      <div data-testid="upload-modal">
        <div>{title}</div>
        <button onClick={onHide}>Close</button>
        <button onClick={() => onUpload({ name: 'small.png', size: 500 })}>
          Upload Small Image
        </button>
        <button
          onClick={() =>
            onUpload({ name: 'large.png', size: 1024 * 1024 + 10 })
          }
        >
          Upload Large Image
        </button>
        <button onClick={() => onUpload({ name: 'crash.png', size: 100 })}>
          Upload Crash
        </button>
      </div>
    );
  };
  return { __esModule: true, default: Mock };
});

import SettingPage from './SettingPage';

describe('SettingPage', () => {
  const makeAuth = (overrides = {}) => {
    const functions = {
      logout: jest.fn(),
      updateUserProfile: jest
        .fn()
        .mockResolvedValue({ success: true, isEmailChanged: false }),
      updateUserPassword: jest.fn().mockResolvedValue(undefined),
      updateAvatar: jest.fn(),
      generateNewAvatarSeed: jest.fn(),
    };
    return {
      user: { name: 'player', email: 'player@email.com' },
      avatarUrl: null,
      avatarSeed: '12345',
      ...functions,
      ...overrides,
    };
  };

  const renderWithAuth = (authOverrides = {}, pageProps = {}) => {
    const auth = makeAuth(authOverrides);
    useAuth.mockReturnValue(auth);
    const setCurrentView = jest.fn();
    render(<SettingPage setCurrentView={setCurrentView} {...pageProps} />);
    return { auth, setCurrentView };
  };

  const begainReader = global.FileReader;
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    global.FileReader = begainReader;
  });

  test('toggle password visibility buttons', async () => {
    renderWithAuth();

    expect(screen.getByText(/Account/i)).toBeInTheDocument();
    expect(screen.getByText(/Manage your profile/i)).toBeInTheDocument();
    expect(screen.getByTestId('boring-avatar')).toBeInTheDocument();

    const passwordInputs = screen.getAllByPlaceholderText(/enter password/i);
    expect(passwordInputs).toHaveLength(2);

    const currentPassword = screen.getByText('Current Password');
    const currentContainer = currentPassword.closest('div');
    const currentToggle = currentContainer.querySelector('button');
    fireEvent.click(currentToggle);
    fireEvent.click(currentToggle);

    const newPassword = screen.getByText('New Password');
    const newContainer = newPassword.closest('div');
    const newToggle = newContainer.querySelector('button');
    fireEvent.click(newToggle);
    fireEvent.click(newToggle);

    await userEvent.click(
      screen.getByRole('button', { name: /upload avatar/i })
    );
    expect(screen.getByTestId('upload-modal')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Close'));
    expect(screen.queryByTestId('upload-modal')).not.toBeInTheDocument();
  });

  test('handle clicking avatar and open upload modal', async () => {
    renderWithAuth();

    fireEvent.click(screen.getByTestId('boring-avatar'));
    expect(screen.getByTestId('upload-modal')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Close'));
    expect(screen.queryByTestId('upload-modal')).not.toBeInTheDocument();
  });

  test('generate new avatar and remove avatar when one exists', async () => {
    const { auth } = renderWithAuth({ avatarUrl: null });
    await userEvent.click(
      screen.getByRole('button', { name: /generate new avatar/i })
    );
    expect(auth.generateNewAvatarSeed).toHaveBeenCalled();

    const { auth: auth2 } = renderWithAuth({
      avatarUrl: '123456',
    });
    await userEvent.click(
      screen.getByRole('button', { name: /remove avatar/i })
    );
    expect(auth2.updateAvatar).toHaveBeenCalledWith(null);
    expect(toast.success).toHaveBeenCalledWith(
      'Avatar removed successfully!',
      expect.any(Object)
    );
  });

  test('handle avatar image upload', async () => {
    const { auth } = renderWithAuth();

    global.FileReader = function () {
      this.onload = null;
      this.readAsDataURL = () => {
        this.onload &&
          this.onload({
            target: { result: '54321' },
          });
      };
    };

    await userEvent.click(
      screen.getByRole('button', { name: /upload avatar/i })
    );
    await userEvent.click(screen.getByText(/upload small/i));
    expect(auth.updateAvatar).toHaveBeenCalledWith('54321');
    expect(toast.success).toHaveBeenCalledWith(
      'Avatar uploaded successfully!',
      expect.any(Object)
    );

    await userEvent.click(screen.getByText(/upload large/i));
    expect(toast.error).toHaveBeenCalledWith(
      'Avatar file must be smaller than 1MB',
      expect.any(Object)
    );

    global.FileReader = function () {
      throw new Error('failed');
    };
    await userEvent.click(screen.getByText(/upload crash/i));
    expect(toast.error).toHaveBeenCalledWith(
      'Failed to upload avatar',
      expect.any(Object)
    );
  });

  test('save profile successfully with email changed', async () => {
    jest.useFakeTimers({ legacy: true });
  
    const setCurrentView = jest.fn();
    const auth = makeAuth({
      updateUserProfile: jest
        .fn()
        .mockResolvedValue({ success: true, isEmailChanged: true }),
    });
    useAuth.mockReturnValue(auth);
    render(<SettingPage setCurrentView={setCurrentView} />);
  
    const [saveProfileBtn] = screen.getAllByRole('button', { name: /^save$/i });
    fireEvent.click(saveProfileBtn);
    await act(async () => { await Promise.resolve(); });
  
    expect(toast.success).toHaveBeenCalledWith(
      'Profile updated successfully!',
      expect.any(Object)
    );
    expect(toast.warning).toHaveBeenCalledWith(
      'Email changed! You will be redirected to login.',
      expect.objectContaining({ autoClose: 8000, position: 'top-right' })
    );
    await act(async () => { await Promise.resolve(); });

    await act(async () => { jest.advanceTimersByTime(4500); });
  
    expect(auth.logout).toHaveBeenCalled();
    expect(setCurrentView).toHaveBeenCalledWith('login');
  
    act(() => { jest.runOnlyPendingTimers(); });
    jest.useRealTimers();
  });

  test('save profile successfully without email change', async () => {
    const { auth } = renderWithAuth({
      updateUserProfile: jest
        .fn()
        .mockResolvedValue({ success: true, isEmailChanged: false }),
    });

    const [saveProfileBtn] = screen.getAllByRole('button', { name: /^save$/i });
    await userEvent.click(saveProfileBtn);

    expect(auth.updateUserProfile).toHaveBeenCalledWith({
      name: 'player',
      email: 'player@email.com',
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Profile updated successfully!',
      expect.any(Object)
    );
    expect(toast.warning).not.toHaveBeenCalled();
    expect(auth.logout).not.toHaveBeenCalled();
  });

  test('shows default error toast', async () => {
    renderWithAuth({
      updateUserProfile: jest.fn().mockResolvedValue({ success: false }),
    });

    const [saveProfileBtn] = screen.getAllByRole('button', { name: /^save$/i });
    await userEvent.click(saveProfileBtn);

    expect(toast.error).toHaveBeenCalledWith(
      'Update failed. Please try again.',
      expect.any(Object)
    );
  });

  test('shows toast with error message', async () => {
    renderWithAuth({
      updateUserProfile: jest.fn().mockRejectedValue(new Error('failed')),
    });

    const [saveProfileBtn] = screen.getAllByRole('button', { name: /^save$/i });
    await userEvent.click(saveProfileBtn);

    expect(toast.error).toHaveBeenCalledWith(
      'failed',
      expect.objectContaining({ autoClose: 8000 })
    );
  });

  test('validation password change', async () => {
    const setCurrentView = jest.fn();
    const auth = makeAuth({
      updateUserPassword: jest.fn().mockResolvedValue(undefined),
    });
    useAuth.mockReturnValue(auth);
    render(<SettingPage setCurrentView={setCurrentView} />);

    const pwInputs = screen.getAllByPlaceholderText(/enter password/i);
    const [currentPassword, newPassword] = pwInputs;

    const [, savePasswordBtn] = screen.getAllByRole('button', { name: /^save$/i });
    await userEvent.click(savePasswordBtn);
    expect(toast.error).toHaveBeenCalledWith(
      "Don't leave any blanks!",
      expect.any(Object)
    );
    toast.error.mockClear();

    await userEvent.type(currentPassword, '12345678');
    await userEvent.type(newPassword, '123');
    await userEvent.click(savePasswordBtn);
    expect(toast.error).toHaveBeenCalledWith(
      "Password's a bit too short (at least 8 characters).",
      expect.any(Object)
    );
    toast.error.mockClear();

    await userEvent.clear(currentPassword);
    await userEvent.clear(newPassword);
    await userEvent.type(currentPassword, '123456789');
    await userEvent.type(newPassword, '123456789');
    await userEvent.click(savePasswordBtn);
    expect(toast.error).toHaveBeenCalledWith(
      "New password can't be the same as the old one!",
      expect.any(Object)
    );
    toast.error.mockClear();

    await userEvent.clear(currentPassword);
    await userEvent.type(currentPassword, '12345678');
    await userEvent.clear(newPassword);
    await userEvent.type(newPassword, 'newPassword123');
    await userEvent.click(savePasswordBtn);
    expect(auth.updateUserPassword).toHaveBeenCalledWith({
      currentPassword: '12345678',
      newPassword: 'newPassword123',
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Password updated successfully!',
      expect.any(Object)
    );
    expect(currentPassword).toHaveValue('');
    expect(newPassword).toHaveValue('');

    toast.success.mockClear();
    auth.updateUserPassword.mockRejectedValueOnce(new Error('failed'));
    await userEvent.type(currentPassword, '12345678');
    await userEvent.type(newPassword, 'newPassword123');
    await userEvent.click(savePasswordBtn);
    expect(toast.error).toHaveBeenCalledWith('failed', expect.any(Object));
  });

  test('name or email onChange update', async () => {
    const updateUserProfile = jest.fn().mockResolvedValue({ success: true, isEmailChanged: false });
    renderWithAuth({ updateUserProfile });
  
    const nameInput = screen.getByDisplayValue('player');
    const emailInput = screen.getByDisplayValue('player@email.com');
  
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'player2');
  
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, 'player2@email.com');

    const [saveProfileBtn] = screen.getAllByRole('button', { name: /^save$/i });
    await userEvent.click(saveProfileBtn);
  
    expect(updateUserProfile).toHaveBeenCalledWith({
      name: 'player2',
      email: 'player2@email.com',
    });
    expect(toast.success).toHaveBeenCalledWith(
      'Profile updated successfully!',
      expect.any(Object)
    );
  });
});
