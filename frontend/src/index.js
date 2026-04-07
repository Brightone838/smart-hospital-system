import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Import styles (order matters: variables first, then global, then theme)
import './styles/variables.css';
import './styles/global.css';
import './styles/theme.css';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
