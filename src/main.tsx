import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './index.css';
import { TransitionProvider } from './components/CartLoader';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TransitionProvider>
      <App />
    </TransitionProvider>
  </StrictMode>,
);
