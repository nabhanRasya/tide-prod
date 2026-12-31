import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {trySessionReload} from './lib/lazyRetry';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  trySessionReload();
});

const ConnectorConsent = lazy(() => import('./components/ConnectorConsent'));

createRoot(document.getElementById('root')!).render(
  window.location.pathname === '/sambungkan' ? (
    <Suspense fallback={null}>
      <ConnectorConsent />
    </Suspense>
  ) : (
    <App />
  ),
);
