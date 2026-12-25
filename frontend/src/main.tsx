import React from 'react';
import ReactDOM from 'react-dom/client';
import 'soodoh-ui/styles.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/animations.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/utilities.css';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
