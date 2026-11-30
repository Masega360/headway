import { useState } from 'react';
import { Check, Contrast, Moon, Sun } from 'lucide-react';
import { Menu } from './ui';

export type Theme = 'oscuro' | 'mixto' | 'claro';

const KEY = 'headway.theme';
const THEMES: { id: Theme; label: string; icon: typeof Sun; help: string }[] = [
  { id: 'oscuro', label: 'Oscuro', icon: Moon, help: 'Todo oscuro' },
  { id: 'mixto', label: 'Mixto', icon: Contrast, help: 'Menú oscuro, tarjetas claras' },
  { id: 'claro', label: 'Claro', icon: Sun, help: 'Todo claro' },
];

export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    if (t === 'oscuro' || t === 'mixto' || t === 'claro') return t;
  } catch {
    /* storage unavailable: fall back to the default */
  }
  return 'mixto';
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* the choice just won't be remembered */
  }
}

export function ThemeSwitcher({ floating = false }: { floating?: boolean }) {
  const [theme, setTheme] = useState<Theme>(getTheme);
  return (
    <div className={`theme-switch${floating ? ' theme-switch--floating' : ''}`} role="group" aria-label="Tema">
      {THEMES.map(({ id, label, icon: Icon, help }) => (
        <button
          key={id}
          aria-pressed={theme === id}
          title={help}
          onClick={() => {
            applyTheme(id);
            setTheme(id);
          }}
        >
          <Icon size={13} />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Compact version for the sidebar: an icon button that opens the three options. */
export function ThemeMenu() {
  const [theme, setTheme] = useState<Theme>(getTheme);
  const current = THEMES.find((t) => t.id === theme)!;
  const CurrentIcon = current.icon;
  return (
    <Menu
      trigger={(toggle) => (
        <button
          className="theme-btn"
          onClick={toggle}
          aria-haspopup="menu"
          aria-label={`Tema: ${current.label}. Cambiar tema`}
          title={`Tema: ${current.label}`}
        >
          <CurrentIcon size={15} />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="menu__label">Tema</div>
          {THEMES.map(({ id, label, icon: Icon, help }) => (
            <button
              key={id}
              role="menuitemradio"
              aria-checked={theme === id}
              onClick={() => {
                applyTheme(id);
                setTheme(id);
                close();
              }}
            >
              <Icon size={15} />
              <span className="theme-opt">
                <span className="theme-opt__label">{label}</span>
                <span className="theme-opt__help">{help}</span>
              </span>
              {theme === id && <Check size={15} className="theme-opt__check" />}
            </button>
          ))}
        </>
      )}
    </Menu>
  );
}
