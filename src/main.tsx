import { render } from 'preact';
import './styles/tokens.css';
import './styles/app.css';
import App from './App';
import { loadWalkthrough, type WalkthroughView } from './lib/walkthrough';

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
    if (event.key === 'Tab' || event.key === 'Escape' || event.key.startsWith('Arrow')) {
      document.documentElement.dataset.focusOrigin = 'keyboard';
    }
  },
  true,
);

function mount(initialView?: WalkthroughView, initialTourFailure = false) {
  render(
    <App initialView={initialView} initialTourFailure={initialTourFailure} />,
    document.getElementById('root')!,
  );
}
if (location.hash === '#walkthrough') {
  void loadWalkthrough().then(
    ({ Walkthrough }) => mount(location.hash === '#walkthrough' ? Walkthrough : undefined),
    () => mount(undefined, true),
  );
} else mount();
