import { lazy, Suspense, useEffect, type ReactElement } from 'react';
import { queryParam, useRoute } from './lib/router';
import { Footer, Masthead } from './components/Chrome';
import { Home } from './components/Home';
import { CasePage } from './components/CasePage';
import { AboutPage, AllCases, ChapterPage, DataPage, MethodPage, MoneyPage, TimelinePage, TvPage, WashPage } from './components/Pages';
import { canonicalPath, metaFor } from './lib/pages';
import { SITE_URL } from './lib/site';
import { ConnectionsPage, PersonPage } from './components/People';
import { ChartPage, NumbersPage } from './components/Numbers';
import { WorsePage } from './components/Fair';
import { OverpaidPage } from './components/Overpaid';
import { NextStop, PageRail } from './components/Navigator';

/** Deep links like /numbers/?at=cag scroll to that element once the page has rendered. */
function useAnchor(route: ReturnType<typeof useRoute>) {
  useEffect(() => {
    const at = queryParam('at');
    if (!at) return;
    let tries = 0;
    const t = window.setInterval(() => {
      const el = document.getElementById(at);
      if (el || ++tries > 20) {
        window.clearInterval(t);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 130;
          window.scrollTo({ top: y, behavior: 'smooth' });
          el.classList.add('flash');
          window.setTimeout(() => el.classList.remove('flash'), 2200);
        }
      }
    }, 120);
    return () => window.clearInterval(t);
  }, [route]);
}


/** Keep the tab title, description and canonical address in step with the page (the static HTML starts them right). */
function useMeta(route: ReturnType<typeof useRoute>) {
  useEffect(() => {
    const m = metaFor(route);
    document.title = m.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', m.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE_URL + canonicalPath(route));
  }, [route]);
}

// The story carries three.js; load it only when someone opens it.
const Story = lazy(() => import('./story/Story'));

export default function App() {
  const route = useRoute();
  useAnchor(route);
  useMeta(route);
  if (route.name === 'story') {
    return (
      <Suspense
        fallback={
          <div className="boot">
            <span className="logo-mark">CJP Archive</span>
            <p>Opening the case files…</p>
          </div>
        }
      >
        <Story start={route.slide || 0} />
      </Suspense>
    );
  }
  let page: ReactElement;
  switch (route.name) {
    case 'case':
      page = <CasePage key={route.id} id={route.id} claim={route.claim} />;
      break;
    case 'chapter':
      page = <ChapterPage key={route.id} id={route.id} />;
      break;
    case 'person':
      page = <PersonPage key={route.id} id={route.id} />;
      break;
    case 'washing-machine':
      page = <WashPage />;
      break;
    case 'money':
      page = <MoneyPage />;
      break;
    case 'connections':
      page = <ConnectionsPage key={route.focus || 'none'} focusId={route.focus} />;
      break;
    case 'timeline':
      page = <TimelinePage key={route.year || 'all'} year={route.year} />;
      break;
    case 'tv':
      page = <TvPage />;
      break;
    case 'method':
      page = <MethodPage />;
      break;
    case 'about':
      page = <AboutPage />;
      break;
    case 'numbers':
      page = route.chart ? <ChartPage key={route.chart} id={route.chart} /> : <NumbersPage />;
      break;
    case 'overpaid':
      page = <OverpaidPage key={route.focus || 'all'} focus={route.focus} />;
      break;
    case 'all':
      page = <AllCases />;
      break;
    case 'data':
      page = <DataPage />;
      break;
    case 'worse':
      page = <WorsePage key={route.focus || 'all'} focus={route.focus} />;
      break;
    default:
      page = <Home />;
  }
  return (
    <>
      <Masthead route={route} />
      {page}
      <NextStop route={route} />
      <PageRail route={route} />
      <Footer />
    </>
  );
}
