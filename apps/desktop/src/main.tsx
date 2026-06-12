import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyUiScaleCss, loadUiPreferences } from './game/uiPreferences';
import './styles.css';

applyUiScaleCss(loadUiPreferences().uiScale);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
