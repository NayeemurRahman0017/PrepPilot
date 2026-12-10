import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// @ts-expect-error CSS is loaded by the bundler and has no TypeScript module declaration.
import './index.css';
import App from './App';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);