import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { useMachineClock } from '../pages/DemoShowcasePage/useMachineClock';
import { useDarkMode } from '../pages/DemoShowcasePage/useDarkMode';
import { useLocale } from '../pages/DemoShowcasePage/useLocale';
import { RouteBoundary } from '../demo/react';
import './mobile.css';
import './preview.css';
import { resolveMobileViewport } from './mobile-viewport';

export default function MobileLayout() {
  useMachineClock();
  const { darkMode } = useDarkMode();
  const { locale } = useLocale();
  const safeAreaProbe = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [darkMode, locale]);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const root = document.documentElement;
    const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
    const originalViewport = meta?.content;
    let contained = false;
    const restoreViewport = () => {
      if (contained && meta && originalViewport) meta.content = originalViewport;
      contained = false;
      root.style.removeProperty('--app-contained-bottom');
    };
    let frame = 0;
    let reservedTop = 0;
    const update = () => {
      const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const standalone = displayMode.matches || iosStandalone;
      const display = standalone ? 'standalone' : 'browser';
      if (root.dataset.appDisplay !== display) root.dataset.appDisplay = display;
      // During launch innerHeight can still exclude the status bar for one
      // layout pass. Read the full document before deciding to use contain.
      const layoutHeight = iosStandalone
        ? Math.max(window.innerHeight, Math.round(root.getBoundingClientRect().height))
        : window.innerHeight;
      const insets = safeAreaProbe.current?.getBoundingClientRect();
      const editing = document.activeElement instanceof HTMLElement && (
        document.activeElement.isContentEditable || document.activeElement.matches('textarea, input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=submit])')
      );
      const geometry = resolveMobileViewport({
        layoutHeight, layoutWidth: window.innerWidth,
        visualHeight: viewport?.height ?? window.innerHeight, visualTop: viewport?.offsetTop ?? 0,
        scale: viewport?.scale ?? 1, standalone, editing,
        screenHeight: window.screen.height, screenWidth: window.screen.width,
        nativeSafeTop: insets?.height ?? 0,
        previousReservedTop: reservedTop,
      });
      reservedTop = geometry.reservedTop;
      // iOS can clip a cover viewport to the height below the status bar
      // while still painting it at screen y=0. Let WebKit move the viewport
      // itself. Contain clears both env() insets, so retain the gesture inset.
      if (!iosStandalone || window.innerWidth >= window.innerHeight && !editing) {
        if (contained) restoreViewport();
      } else if (!contained && !editing && reservedTop > 0 && meta && originalViewport?.includes('viewport-fit=cover')) {
        root.style.setProperty('--app-contained-bottom', `${insets?.width ?? 0}px`);
        contained = true;
        meta.content = originalViewport.replace('viewport-fit=cover', 'viewport-fit=contain');
      }
      if (contained && !editing && viewport?.scale === 1 && window.scrollY !== 0) window.scrollTo(0, 0);
      root.style.setProperty('--app-height', `${geometry.height}px`);
      root.style.setProperty('--app-top', `${geometry.top}px`);
      root.style.setProperty('--app-reserved-top', `${reservedTop}px`);
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    // WebKit can publish the CSS safe area after the viewport resize.
    const observer = new ResizeObserver(scheduleUpdate);
    if (safeAreaProbe.current) observer.observe(safeAreaProbe.current);
    viewport?.addEventListener('resize', scheduleUpdate);
    viewport?.addEventListener('scroll', scheduleUpdate);
    displayMode.addEventListener('change', scheduleUpdate);
    for (const event of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(event, scheduleUpdate);
    for (const event of ['focusin', 'focusout', 'visibilitychange']) document.addEventListener(event, scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      restoreViewport();
      viewport?.removeEventListener('resize', scheduleUpdate);
      viewport?.removeEventListener('scroll', scheduleUpdate);
      displayMode.removeEventListener('change', scheduleUpdate);
      for (const event of ['resize', 'orientationchange', 'pageshow']) window.removeEventListener(event, scheduleUpdate);
      for (const event of ['focusin', 'focusout', 'visibilitychange']) document.removeEventListener(event, scheduleUpdate);
      delete root.dataset.appDisplay;
      for (const property of ['--app-height', '--app-top', '--app-reserved-top']) root.style.removeProperty(property);
    };
  }, []);
  return <div className="mobile-preview">
    <div ref={safeAreaProbe} className="app-safe-area-probe" aria-hidden="true" />
    <div className="mobile-preview-stage"><main className={`mobile-app ${darkMode ? 'app-dark' : ''}`}><RouteBoundary><Outlet /></RouteBoundary></main></div>
  </div>;
}
