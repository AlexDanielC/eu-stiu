import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AuthProvider } from './context/AuthContext';
import { removeLegacyAccountData } from './repositories/legacy';
import { contentStore } from './repositories/contentStore';
// Fonturile sunt incluse în proiect (fără Google Fonts), ca site-ul să arate la fel pe orice dispozitiv:
// Inter pentru tot textul (grosimile folosite: 400, 500, 600, 700, 800), Plus Jakarta Sans 800 pentru logo.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './index.css';

removeLegacyAccountData();
// Conținutul publicat din editor se cere imediat, în paralel cu verificarea contului.
void contentStore.start();

const root = document.getElementById('root');
if (!root) throw new Error('Elementul #root lipsește din index.html');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
