import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FaEye, FaEyeSlash, FaSync } from "react-icons/fa";
import { useAuth } from '../../contexts/AuthContext';
import { toast, ToastContainer } from 'react-toastify';
import Avatar from 'boring-avatars';

const Container = styled.div`
  padding: 1rem;
  max-width: 800px;
  margin-left: 3rem;
`;

const Header = styled.div`
  margin-bottom: 2rem;
  border-bottom: 1px solid #B8B8B8;

  h1 {
    font-size: 2rem;
    font-weight: bold;
    margin-bottom: 0.5rem;
  }
  
  p {
    color: #808080;
  }
`;

const ProfileSection = styled.div`
  display: flex;
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 2rem;
  padding-bottom: 2rem;
`;

const ProfileAvatar = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: #DBEAED;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
`;

const ProfileInfo = styled.div`
  h3 {
    font-size: 1.125rem;
    font-weight: 600;
    margin-bottom: 0.25rem;
  }
  
  p {
    color: #808080;
    font-size: 0.875rem;
    margin-bottom: 0.5rem;
  }
  
  button {
    color: #D97706;
    background: none;
    border: none;
    font-weight: 500;
    cursor: pointer;
    font-size: 0.875rem;
    
    &:hover {
      text-decoration: underline;
    }
  }
`;

const Section = styled.div`
  margin-bottom: 2rem;
  
  h3 {
    font-size: 1.25rem;
    font-weight: 600;
    margin-bottom: 1.5rem;
  }
`;

const FormGroup = styled.div`
  margin-bottom: 1.5rem;
  
  label {
    display: block;
    font-weight: 500;
    margin-bottom: 0.5rem;
    color: #333;
  }
`;

const InputContainer = styled.div`
  display: flex;
  align-items: center;
  background-color: #fff;
  border-radius: 25px;
  padding: 12px 16px;
  border: 1px solid #d1d5db;
  width: 100%;
  max-width: 400px;
  
  &:focus-within {
    border-color: #D97706;
    box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.1);
  }
`;

const InputField = styled.input`
  flex: 1;
  border: none;
  outline: none;
  font-size: 16px;
  background-color: transparent;
  color: #333;

  ::placeholder {
    color: #9CA3AF;
  }
`;

const ToggleIcon = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  
  &:hover {
    color: #374151;
  }
`;

const SaveButton = styled.button`
  background-color: #D97706;
  color: white;
  border: none;
  padding: 12px 20px;
  border-radius: 25px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: #B45309;
  }
`;

const PasswordInput = ({ placeholder, value, onChange, name, autoComplete }) => {
  const [visible, setVisible] = useState(false);

  return (
    <InputContainer>
      <InputField
        type={visible ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        name={name}
        autoComplete={autoComplete}
      />
      <ToggleIcon onClick={() => setVisible(v => !v)}>
        {visible ? <FaEye /> : <FaEyeSlash />}
      </ToggleIcon>
    </InputContainer>
  );
};

const RegularInput = ({ placeholder, value, onChange, type = "text" }) => {
  return (
    <InputContainer>
      <InputField
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
    </InputContainer>
  );
};

const greetings = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return "Good morning";
  } else if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  } else if (hour >= 17 && hour < 22) {
    return "Good evening";
  } else {
    return "Good night";
  }
};

const avatarColors = ['#92A1C6', '#146A7C', '#F0AB3D', '#C271B4', '#C20D90'];

const getAvatarSeed = (email) => {
  const key = `avatar-seed-${email}`;
  let seed = sessionStorage.getItem(key);

  if (!seed) {
    seed = Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem(key, seed);
  }

  return seed;
};

const SettingPage = ({ setCurrentView }) => {
  const { user, logout, updateUserProfile, updateUserPassword } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [avatarSeed, setAvatarSeed] = useState(() => getAvatarSeed(user?.email || 'default'));

  const handleGenerateAvatar = () => {
    const newSeed = Math.random().toString(36).substring(2, 15);
    setAvatarSeed(newSeed);
    sessionStorage.setItem(`avatar-seed-${user.email}`, newSeed);
  };

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user])

  const handleSaveProfile = async () => {
    const toastConfig = {
      position: "top-right",
      autoClose: 5000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
    };

    try {
      const { isEmailChanged, success } = await updateUserProfile({ name, email });

      if (success) {
        toast.success('Profile updated successfully!', toastConfig);

        if (isEmailChanged) {
          toast.warning('Email changed! You will be redirected to login.', {
            ...toastConfig,
            autoClose: 8000,
            position: "top-right"
          });

          setTimeout(() => {
            logout();
            setCurrentView('login');
          }, 4500);
        }
      } else {
        toast.error('Update failed. Please try again.', toastConfig);
      }
    } catch (error) {
      toast.error(error.message || 'Failed to update profile', {
        ...toastConfig,
        autoClose: 8000
      });
    }
  };

  const handleSavePassword = async () => {
    const errorMess = {
      position: "bottom-right",
      autoClose: 10000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
    };

    const successMess = {
      position: "bottom-right",
      autoClose: 5000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
    };

    if (!currentPassword || !newPassword) {
      toast.error("Don't leave any blanks!", errorMess);
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password's a bit too short (at least 8 characters).", errorMess);
      return;
    }

    if (newPassword === currentPassword) {
      toast.error("New password can't be the same as the old one!", errorMess);
      return;
    }

    try {
      await updateUserPassword({ currentPassword, newPassword });
      toast.success('Password updated successfully!', successMess);
      setCurrentPassword('');
      setNewPassword('');
    } catch (error) {
      toast.error(error.message || 'Failed to update password', errorMess);
    }
  };

  return (
    <Container>
      <Header>
        <h1>Account</h1>
        <p>Manage your profile</p>
      </Header>

      <ProfileSection>
        <ProfileAvatar>
          <Avatar
            size={80}
            name={avatarSeed}
            variant="beam"
            colors={avatarColors}
          />
        </ProfileAvatar>
        <ProfileInfo>
          <h3>{greetings()}, {user.name}</h3>
          <p>{user.email}</p>
          <button onClick={handleGenerateAvatar}>
            <FaSync style={{marginLeft: '-5px', marginRight: '5px' }}/>
            Generate New Avatar
          </button>
        </ProfileInfo>
      </ProfileSection>

      <Section>
        <h3>Details</h3>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'end' }}>
          <FormGroup style={{ flex: 1 }}>
            <label>Full Name</label>
            <RegularInput
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormGroup>

          <FormGroup style={{ flex: 1 }}>
            <label>Email address</label>
            <RegularInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormGroup>
        </div>
        <SaveButton
          style={{ marginBottom: '1.5rem' }}
          onClick={handleSaveProfile}
        >
          Save
        </SaveButton>
      </Section>

      <Section>
        <h3>Change Password</h3>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'end' }}>
          <FormGroup style={{ flex: 1 }}>
            <label>Current Password</label>
            <PasswordInput
              name="currentPasswordInput"
              autoComplete="current-password"
              placeholder="Enter password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </FormGroup>

          <FormGroup style={{ flex: 1 }}>
            <label>New Password</label>
            <PasswordInput
              name="newPasswordInput"
              autoComplete="new-password"
              placeholder="Enter password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </FormGroup>
        </div>
        <SaveButton
          style={{ marginBottom: '1.5rem' }}
          onClick={handleSavePassword}
        >
          Save
        </SaveButton>
      </Section>
      <ToastContainer />
    </Container>
  );
};

export default SettingPage;
