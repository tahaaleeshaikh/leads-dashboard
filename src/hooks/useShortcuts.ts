import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const GO: Record<string, string> = { d: '/dashboard', f: '/finder', l: '/leads', a: '/audits', r: '/reports', s: '/settings' };

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

/** Keyboard shortcuts: "G" then D/F/L/A/S to navigate, "/" to focus the global search. */
export function useShortcuts(): void {
  const navigate = useNavigate();
  useEffect(() => {
    let armed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key === '/') {
        const input = document.getElementById('global-search') as HTMLInputElement | null;
        if (input) {
          e.preventDefault();
          input.focus();
        }
        return;
      }
      if (armed) {
        const dest = GO[e.key.toLowerCase()];
        armed = false;
        clearTimeout(timer);
        if (dest) {
          e.preventDefault();
          navigate(dest);
        }
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        armed = true;
        timer = setTimeout(() => (armed = false), 1200);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
  }, [navigate]);
}
