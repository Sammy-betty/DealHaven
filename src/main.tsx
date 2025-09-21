import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { registerSW } from './lib/serviceWorker'

// Register service worker for caching and offline support
if (import.meta.env.PROD) {
  registerSW({
    onUpdate: (registration) => {
      console.log('New content available, please refresh');
      // Optionally show a toast notification to the user
      if (window.confirm('New version available! Would you like to refresh?')) {
        window.location.reload();
      }
    },
    onSuccess: (registration) => {
      console.log('Content cached for offline use');
    },
    onError: (error) => {
      console.error('Service worker registration failed:', error);
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
