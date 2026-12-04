import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { UserProvider } from './UserContext.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(<UserProvider><App /></UserProvider>);
