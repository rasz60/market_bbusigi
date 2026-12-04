import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './index.css';
import { TransitionProvider } from './components/CartLoader';
import App from './App';
import { BackRoot } from './lib/back';
import { BRAND } from './config/brand';

document.title = BRAND.appName;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TransitionProvider>
      <App />
      <BackRoot />
    </TransitionProvider>
  </StrictMode>,
);
