import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Silently capture and ignore benign environment WebSocket errors and Vite HMR warnings
if (typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    const reasonStr = String(event.reason || "");
    const reasonMsg = String(event.reason?.message || "");
    if (
      reasonStr.includes("WebSocket") || 
      reasonMsg.includes("WebSocket") ||
      reasonStr.includes("vite") ||
      reasonMsg.includes("vite")
    ) {
      event.preventDefault();
      console.warn("Captured and ignored expected sandboxed environment WebSocket rejection:", event.reason);
    }
  });

  window.addEventListener("error", (event) => {
    const msg = String(event.message || "");
    if (msg.includes("WebSocket") || msg.includes("vite")) {
      event.preventDefault();
      console.warn("Captured and ignored expected sandboxed environment WebSocket error:", event.message);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
