import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import './styles/viz.css';
import './styles/nav.css';
import './styles/mart.css';

const root = createRoot(document.getElementById('root')!);

// Paint something at once; the app and its case data load as a separate chunk.
root.render(
  <div className="boot">
    <span className="logo-mark">CJP Archive</span>
    <p>Loading the case files…</p>
  </div>,
);

import('./App').then(({ default: App }) => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
