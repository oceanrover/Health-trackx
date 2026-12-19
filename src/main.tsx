import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { classifyMapsConsoleError, type MapsErrorCategory } from './utils/activityMap';

if (typeof window !== 'undefined') {
  const win = window as Window & { gm_authFailure?: () => void };
  const prevGmAuthFailure = typeof win.gm_authFailure === 'function' ? win.gm_authFailure : null;
  let lastMapsError: MapsErrorCategory | null = null;

  const dispatchAuthFailure = (category: MapsErrorCategory) => {
    if (category === 'quota' || category === 'billing') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { category } }));
    } else {
      window.dispatchEvent(
        new CustomEvent('gmp-auth-failure', {
          detail: {
            category,
            origin: window.location.origin,
          },
        })
      );
    }
  };

  win.gm_authFailure = () => {
    if (prevGmAuthFailure) {
      try {
        prevGmAuthFailure();
      } catch {
        // Ignore downstream hook errors
      }
    }
    dispatchAuthFailure(lastMapsError ?? 'auth');
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    origConsoleError(...args);
    const msg = args.map((arg) => String(arg)).join(' ');
    const category = classifyMapsConsoleError(msg);
    if (category) {
      lastMapsError = category;
      dispatchAuthFailure(category);
    }
  };
}

createRoot(document.getElementById('root')!).render(<App />);

