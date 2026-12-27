import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ToastProvider } from './components/Toast';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        <ToastProvider>
          <App />
        </ToastProvider>
      </LazyMotion>
    </MotionConfig>
  </StrictMode>,
);
