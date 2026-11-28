import React, {useEffect, useState} from 'react';
import {AboutModal} from './components/AboutModal';
import {CommandPalette} from './components/CommandPalette';
import {InputPromptModal} from './components/InputPromptModal';
import {QuickOpenModal} from './components/QuickOpenModal';
import {SettingsModal} from './components/SettingsModal';
import {ToastContainer} from './components/ToastContainer';
import {HomePage} from './pages/HomePage';
import {IdeWorkspacePage} from './pages/IdeWorkspacePage';
import {useIdeStore} from './stores/useIdeStore';

function parseHashRoute(): {view: 'home' | 'ide'; projectId?: string} {
  const hash = window.location.hash || '#/';
  const match = hash.match(/^#\/ide\/([^/?#]+)/);
  if (match) {
    return {view: 'ide', projectId: decodeURIComponent(match[1])};
  }
  return {view: 'home'};
}

export default function App() {
  const initialized = useIdeStore((s) => s.initialized);
  const activeProject = useIdeStore((s) => s.activeProject);
  const initApp = useIdeStore((s) => s.initApp);
  const openProjectById = useIdeStore((s) => s.openProjectById);

  const [route, setRoute] = useState(parseHashRoute);

  useEffect(() => {
    void initApp();
  }, [initApp]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Support ?autostart=1 and deep-link #/ide/:id restoration after IndexedDB loads
  useEffect(() => {
    if (!initialized) return;
    const {activeProject: currentActive, projects: allProjects} = useIdeStore.getState();
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !currentActive && allProjects.length > 0) {
      const target = allProjects[0];
      void openProjectById(target.id).then(() => {
        window.location.hash = `#/ide/${encodeURIComponent(target.id)}`;
      });
      return;
    }
    if (route.view === 'ide' && route.projectId && currentActive?.id !== route.projectId) {
      void openProjectById(route.projectId).then((loaded) => {
        if (!loaded) {
          window.location.hash = '#/';
        }
      });
    }
  }, [initialized, route, openProjectById]);

  const navigateToIde = (projectId: string) => {
    window.location.hash = `#/ide/${encodeURIComponent(projectId)}`;
  };

  const navigateHome = () => {
    window.location.hash = '#/';
  };

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F172A] text-slate-100 text-sm font-display">
        Loading Paradox Code workspace...
      </div>
    );
  }

  return (
    <>
      {route.view === 'ide' && activeProject ? (
        <IdeWorkspacePage onGoHome={navigateHome} />
      ) : (
        <HomePage onOpenIde={navigateToIde} />
      )}

      <CommandPalette />
      <QuickOpenModal />
      <SettingsModal />
      <AboutModal />
      <InputPromptModal />
      <ToastContainer />
    </>
  );
}
