import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import HostPage from './pages/HostPage';
import TVPage from './pages/TVPage';
import BuzzerPage from './pages/BuzzerPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/host/:roomCode" element={<HostPage />} />
        <Route path="/tv" element={<TVPage />} />
        <Route path="/tv/:roomCode" element={<TVPage />} />
        <Route path="/buzzer" element={<BuzzerPage />} />
        <Route path="/buzzer/:roomCode" element={<BuzzerPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
