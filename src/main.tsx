import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {trySessionReload} from './lib/lazyRetry';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  trySessionReload();
});

createRoot(document.getElementById('root')!).render(<App />);
