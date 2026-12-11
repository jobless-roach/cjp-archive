import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts are served from this site (fontsource packages), not Google Fonts: faster first paint, and readers' IPs never reach Google.
import '@fontsource/anton/400';
import '@fontsource/big-shoulders-stencil-display/800';
import '@fontsource/big-shoulders-stencil-display/900';
import '@fontsource/archivo/500';
import '@fontsource/archivo/600';
import '@fontsource/archivo/700';
import '@fontsource/archivo/800';
import '@fontsource/ibm-plex-mono/400';
import '@fontsource/ibm-plex-mono/500';
import '@fontsource/ibm-plex-mono/600';
import '@fontsource-variable/newsreader/opsz';
import '@fontsource-variable/source-serif-4/opsz';
import './styles/app.css';
import './styles/viz.css';
import './styles/nav.css';
import './styles/mart.css';

const el = document.getElementById('root')!;
const root = createRoot(el);

// Every page ships as static HTML (scripts/prerender.mjs). If that copy is this page, keep it on screen
// while the app and its case data load; otherwise (an address with no static copy) show the loader.
const staticPage = el.querySelector<HTMLElement>('[data-static]');
const isThisPage = staticPage && staticPage.dataset.static === window.location.pathname && !window.location.hash.startsWith('#/');
if (!isThisPage) {
  root.render(
    <div className="boot">
      <span className="logo-mark">CJP Archive</span>
      <p>Loading the case files…</p>
    </div>,
  );
}

import('./App').then(({ default: App }) => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
