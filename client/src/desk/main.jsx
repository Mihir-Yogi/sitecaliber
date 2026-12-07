import React from 'react';
import { createRoot } from 'react-dom/client';
import Desk from './Desk.jsx';
import './desk.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Desk />
  </React.StrictMode>
);
