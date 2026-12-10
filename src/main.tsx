import { render } from 'preact';
import './styles/tokens.css';
import './styles/app.css';
import App from './App';

// Chromium treats clicked text fields as focus-visible. Keep their pointer state quiet.
document.addEventListener(
  'pointerdown',
  () => {
    document.documentElement.dataset.focusOrigin = 'pointer';
  },
  true,
);
document.addEventListener(
  'keydown',
  (event) => {
    if (
      event.key === 'Tab' ||
      event.key === 'Escape' ||
      event.key.startsWith('Arrow')
    ) {
      document.documentElement.dataset.focusOrigin = 'keyboard';
    }
  },
  true,
);

render(<App />, document.getElementById('root')!);
