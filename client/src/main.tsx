import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Admin from './Admin';
import Player from './Player';
import './index.css';

const isPlayer = location.pathname.startsWith('/player');
createRoot(document.getElementById('root')!).render(<StrictMode>{isPlayer ? <Player /> : <Admin />}</StrictMode>);
