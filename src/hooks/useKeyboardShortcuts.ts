import {useEffect} from 'react';
import {useIdeStore} from '../stores/useIdeStore';

export function useKeyboardShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const state = useIdeStore.getState();

      if (e.key === 'Escape') {
        if (state.commandPaletteOpen) state.setModalState('commandPaletteOpen', false);
        else if (state.quickOpenOpen) state.setModalState('quickOpenOpen', false);
        else if (state.settingsOpen) state.setModalState('settingsOpen', false);
        else if (state.aboutOpen) state.setModalState('aboutOpen', false);
        else if (state.gotoLineOpen) state.setModalState('gotoLineOpen', false);
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        state.setModalState('commandPaletteOpen', !state.commandPaletteOpen);
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        state.setModalState('quickOpenOpen', !state.quickOpenOpen);
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void state.saveAllFiles();
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void state.saveActiveFile();
        return;
      }

      if (mod && e.key === 'Enter') {
        e.preventDefault();
        void state.runFile();
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        state.setSidebarOpen(!state.sidebarOpen);
        return;
      }

      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        state.setActivityView('search');
        state.setSidebarOpen(true);
        return;
      }

      if (mod && !e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        state.setModalState('gotoLineOpen', true);
        return;
      }

      if (e.shiftKey && e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void state.formatActiveDocument();
        return;
      }

      if (e.key === 'F8' && state.problems.length > 0) {
        e.preventDefault();
        const first = state.problems[0];
        state.requestRevealLine(first.filePath, first.line);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
