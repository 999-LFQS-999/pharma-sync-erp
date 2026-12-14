import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './context/AuthContext.jsx';
import { ErpProvider } from './context/ErpContext.jsx';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ErpProvider>
        <App />
      </ErpProvider>
    </AuthProvider>
  </StrictMode>
);
