import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';

const Container = styled.div`
  padding: 2rem;
  max-width: 800px;
  margin: 0 auto;
`;

const Header = styled.div`
  margin-bottom: 2rem;
  
  h1 {
    font-size: 2rem;
    font-weight: bold;
    margin-bottom: 0.5rem;
  }
  
  p {
    color: #666;
  }
`;

const SettingPage = () => {
  const { user } = useAuth();

  return (
    <Container>
      <Header>
        <h1>Settings</h1>
        <p>Manage your account settings and preferences</p>
      </Header>

      <div>
        <h3>Account Information</h3>
        <p>Email: {user?.email}</p>
        <p>Name: {user?.name || 'Loading...'}</p>
      </div>
    </Container>
  );
};

export default SettingPage;