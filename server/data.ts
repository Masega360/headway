// In-memory mock data. Everything resets when the server restarts.
import type {
  ActivityItem,
  Branch,
  CodeMark,
  Connector,
  DiffFile,
  DiffLine,
  Person,
  Presence,
  PullRequest,
  SprintInfo,
  Ticket,
} from '../src/types';

const now = Date.now();
/** ISO timestamp `min` minutes ago, so relative times ("hace 2 h") stay true whenever you run it. */
export const ago = (min: number) => new Date(now - min * 60_000).toISOString();

export const ME = 'martin' as const;

export const people: Person[] = [
  { id: 'martin', name: 'Martin', role: 'Developer' },
  { id: 'ana', name: 'Ana', role: 'Developer' },
  { id: 'juan', name: 'Juan', role: 'Developer' },
  { id: 'sofi', name: 'Sofi', role: 'Developer' },
];

export const connectors: Connector[] = [
  {
    id: 'linear',
    name: 'Linear',
    workspace: 'TP6',
    connected: true,
    detail: 'Tickets, estados y criterios de aceptación del sprint',
    lastSync: ago(1),
  },
  {
    id: 'github',
    name: 'GitHub',
    workspace: 'grupo6/cinematch',
    connected: true,
    detail: 'Ramas, PRs, diffs y archivos en edición',
    lastSync: ago(0.5),
  },
];

export const sprint: SprintInfo = {
  name: 'Sprint 4',
  range: '14 al 25 de diciembre',
  daysLeft: 5,
  totalDays: 10,
  burndown: [
    { day: 'lun 14', ideal: 44, real: 44 },
    { day: 'mar 15', ideal: 39.6, real: 42 },
    { day: 'mié 16', ideal: 35.2, real: 37 },
    { day: 'jue 17', ideal: 30.8, real: 34 },
    { day: 'vie 18', ideal: 26.4, real: 32 },
    { day: 'lun 21', ideal: 22, real: null },
    { day: 'mar 22', ideal: 17.6, real: null },
    { day: 'mié 23', ideal: 13.2, real: null },
    { day: 'jue 24', ideal: 8.8, real: null },
    { day: 'vie 25', ideal: 0, real: null },
  ],
};

// ---------------------------------------------------------------------------
// Tickets (what Linear would give us)
// ---------------------------------------------------------------------------

const req = (ticket: string, texts: string[]) =>
  texts.map((text, i) => ({ id: `${ticket}-r${i + 1}`, text }));

export const tickets: Ticket[] = [
  // --- Martin
  {
    id: 'TP6-45',
    title: 'Tests de búsqueda',
    description:
      'Cubrir con tests la búsqueda por título y el filtro por género antes de la demo. Usar Testing Library y mockear la API de películas.',
    assigneeId: 'martin',
    status: 'por_hacer',
    availability: 'libre',
    priority: 'alta',
    estimate: 2,
    labels: ['testing', 'search'],
    requirements: req('TP6-45', [
      'Tests de la búsqueda por título, con y sin resultados.',
      'Tests del filtro por género (uno y varios géneros).',
      'La cobertura de src/features/search supera el 80%.',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/features/search/__tests__/SearchPage.test.tsx'],
    updatedAt: ago(60 * 20),
  },
  {
    id: 'TP6-46',
    title: 'Ordenar por puntuación',
    description:
      'Agregar un selector para ordenar los resultados por puntuación (mayor a menor) o por año de estreno.',
    assigneeId: 'martin',
    status: 'por_hacer',
    availability: 'libre',
    priority: 'media',
    estimate: 3,
    labels: ['search'],
    requirements: req('TP6-46', [
      'Selector "Ordenar por" con Puntuación y Año.',
      'El orden elegido se mantiene al cambiar de página.',
      'Por defecto se ordena por puntuación.',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/features/search/SortSelect.tsx', 'src/components/MovieGrid.tsx'],
    updatedAt: ago(60 * 26),
  },
  {
    id: 'TP6-38',
    title: 'Login con Google',
    description:
      'Permitir iniciar sesión con Google usando OAuth. Se apoya en la base del login (TP6-35) que todavía está en review.',
    assigneeId: 'martin',
    status: 'por_hacer',
    availability: 'bloqueado',
    priority: 'alta',
    estimate: 3,
    labels: ['auth'],
    requirements: req('TP6-38', [
      'Botón "Continuar con Google" en la pantalla de login.',
      'Si el usuario no existe, se crea la cuenta automáticamente.',
      'Los errores de OAuth se muestran con un mensaje claro.',
    ]),
    dependsOn: ['TP6-35'],
    blocks: [],
    probableFiles: ['src/features/auth/LoginForm.tsx', 'src/features/auth/session.ts'],
    updatedAt: ago(60 * 24),
  },
  {
    id: 'TP6-40',
    title: 'Refactor del header',
    description:
      'Separar el header en subcomponentes (Logo, Links, SearchBar) y mover los estilos a CSS modules. No cambia el comportamiento visible.',
    assigneeId: 'martin',
    status: 'por_hacer',
    availability: 'choca',
    priority: 'media',
    estimate: 3,
    labels: ['refactor', 'ui'],
    requirements: req('TP6-40', [
      'Header dividido en Logo, HeaderLinks y SearchBar.',
      'Estilos migrados a header.module.css.',
      'Sin cambios visuales (comparar con capturas actuales).',
    ]),
    dependsOn: [],
    blocks: ['TP6-44'],
    probableFiles: ['src/components/Header.tsx', 'src/styles/header.css'],
    updatedAt: ago(60 * 30),
  },
  {
    id: 'TP6-42',
    title: 'Filtro por género',
    description:
      'En la página de búsqueda, permitir filtrar las películas por uno o más géneros. La búsqueda tiene que poder compartirse por link.',
    assigneeId: 'martin',
    status: 'en_review',
    priority: 'alta',
    estimate: 3,
    labels: ['search', 'ui'],
    requirements: req('TP6-42', [
      'Se puede filtrar el listado de películas por uno o más géneros.',
      'Los géneros elegidos quedan en la URL (?generos=drama,comedia) para compartir la búsqueda.',
      'Si no hay resultados se muestra un estado vacío con un botón para limpiar los filtros.',
      'No se dispara una request por cada click: la búsqueda espera 300 ms (debounce).',
    ]),
    dependsOn: [],
    blocks: ['TP6-45'],
    probableFiles: ['src/features/search/GenreFilter.tsx', 'src/features/search/SearchPage.tsx', 'src/api/movies.ts'],
    branch: 'tp6-42-filtro-genero',
    prId: 57,
    updatedAt: ago(130),
  },
  {
    id: 'TP6-39',
    title: 'Búsqueda por título',
    description: 'Buscar películas por título mientras el usuario escribe.',
    assigneeId: 'martin',
    status: 'listo',
    priority: 'alta',
    estimate: 2,
    labels: ['search'],
    requirements: req('TP6-39', [
      'Los resultados se actualizan mientras se escribe.',
      'Si no hay coincidencias se muestra "Sin resultados".',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/components/SearchBar.tsx'],
    branch: 'tp6-39-busqueda-titulo',
    prId: 53,
    updatedAt: ago(60 * 22),
  },
  // --- Ana
  {
    id: 'TP6-35',
    title: 'Base del login',
    description: 'Formulario de login con email y contraseña, y manejo de la sesión.',
    assigneeId: 'ana',
    status: 'en_review',
    priority: 'urgente',
    estimate: 3,
    labels: ['auth'],
    requirements: req('TP6-35', [
      'Formulario de email y contraseña con validación de campos.',
      'Los errores del servidor se muestran debajo del formulario.',
      'La sesión se guarda y se mantiene al recargar la página.',
    ]),
    dependsOn: [],
    blocks: ['TP6-38'],
    probableFiles: ['src/features/auth/LoginForm.tsx', 'src/features/auth/session.ts'],
    branch: 'tp6-35-login-base',
    prId: 54,
    updatedAt: ago(60 * 20),
  },
  {
    id: 'TP6-47',
    title: 'Favoritos',
    description: 'Guardar películas en favoritos y listarlas en /favoritos.',
    assigneeId: 'ana',
    status: 'en_curso',
    priority: 'media',
    estimate: 5,
    labels: ['feature'],
    requirements: req('TP6-47', [
      'Botón de corazón en cada película.',
      'Página /favoritos con la lista guardada.',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/features/favorites/Favorites.tsx'],
    branch: 'tp6-47-favoritos',
    updatedAt: ago(25),
  },
  {
    id: 'TP6-36',
    title: 'Detalle de película',
    description: 'Página con la ficha completa de una película.',
    assigneeId: 'ana',
    status: 'listo',
    priority: 'alta',
    estimate: 3,
    labels: ['feature'],
    requirements: req('TP6-36', ['Ficha con póster, sinopsis, año y géneros.']),
    dependsOn: [],
    blocks: [],
    probableFiles: [],
    updatedAt: ago(60 * 30),
  },
  // --- Juan
  {
    id: 'TP6-41',
    title: 'Header responsive',
    description: 'Adaptar el header a mobile con un menú hamburguesa.',
    assigneeId: 'juan',
    status: 'en_review',
    priority: 'alta',
    estimate: 3,
    labels: ['ui', 'mobile'],
    requirements: req('TP6-41', [
      'En pantallas de menos de 768 px el header muestra un botón de menú en lugar de los links.',
      'El menú se abre y se cierra con el botón y con Esc, y se puede usar con teclado y lector de pantalla.',
      'El logo y el buscador siguen visibles en mobile.',
      'El layout de escritorio (1024 px o más) no cambia.',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/components/Header.tsx', 'src/styles/header.css'],
    branch: 'tp6-41-header-responsive',
    prId: 56,
    updatedAt: ago(4),
  },
  {
    id: 'TP6-37',
    title: 'API de películas',
    description: 'Cliente de la API de películas con manejo de errores.',
    assigneeId: 'juan',
    status: 'listo',
    priority: 'urgente',
    estimate: 5,
    labels: ['api'],
    requirements: req('TP6-37', ['searchMovies y getMovie tipados.']),
    dependsOn: [],
    blocks: [],
    probableFiles: [],
    updatedAt: ago(60 * 50),
  },
  {
    id: 'TP6-48',
    title: 'Skeleton loaders',
    description: 'Placeholders mientras cargan los resultados.',
    assigneeId: 'juan',
    status: 'listo',
    priority: 'baja',
    estimate: 2,
    labels: ['ui'],
    requirements: req('TP6-48', ['Skeleton en la grilla de películas.']),
    dependsOn: [],
    blocks: [],
    probableFiles: [],
    updatedAt: ago(60 * 70),
  },
  // --- Sofi
  {
    id: 'TP6-43',
    title: 'Nav mobile',
    description: 'Barra de navegación inferior para mobile.',
    assigneeId: 'sofi',
    status: 'en_review',
    priority: 'alta',
    estimate: 3,
    labels: ['ui', 'mobile'],
    requirements: req('TP6-43', [
      'En mobile aparece una barra inferior con Inicio, Buscar y Favoritos.',
      'El ítem de la sección actual se ve resaltado.',
      'La barra no tapa el contenido (se reserva espacio al final de la página).',
    ]),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/components/Nav.tsx', 'src/components/Header.tsx'],
    branch: 'tp6-43-nav-mobile',
    prId: 58,
    updatedAt: ago(12),
  },
  {
    id: 'TP6-44',
    title: 'Menú de usuario',
    description: 'Menú desplegable con perfil y cerrar sesión en el header.',
    assigneeId: 'sofi',
    status: 'por_hacer',
    availability: 'bloqueado',
    priority: 'media',
    estimate: 2,
    labels: ['ui'],
    requirements: req('TP6-44', ['Avatar en el header que abre el menú.', 'Opción "Cerrar sesión".']),
    dependsOn: ['TP6-40'],
    blocks: [],
    probableFiles: ['src/components/Header.tsx'],
    updatedAt: ago(60 * 28),
  },
  {
    id: 'TP6-49',
    title: 'Modo oscuro',
    description: 'Respetar prefers-color-scheme y permitir cambiarlo a mano.',
    assigneeId: 'sofi',
    status: 'por_hacer',
    availability: 'libre',
    priority: 'baja',
    estimate: 2,
    labels: ['ui'],
    requirements: req('TP6-49', ['Toggle de tema en el header.', 'Se recuerda la elección.']),
    dependsOn: [],
    blocks: [],
    probableFiles: ['src/styles/theme.css'],
    updatedAt: ago(60 * 40),
  },
];

// ---------------------------------------------------------------------------
// Diffs (what GitHub would give us)
// ---------------------------------------------------------------------------

/** Parses a unified-diff body into numbered lines and fixes the hunk header counts. */
function diff(path: string, change: DiffFile['change'], src: string): DiffFile {
  const lines: DiffLine[] = [];
  let oldNo = 0;
  let newNo = 0;
  const rows = src.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n');
  for (const raw of rows) {
    if (raw.startsWith('@@')) {
      const m = /@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)/.exec(raw);
      if (!m) throw new Error(`bad hunk: ${raw}`);
      oldNo = Number(m[1]);
      newNo = Number(m[2]);
      lines.push({ type: 'hunk', content: m[3] ?? '', oldNo, newNo });
      continue;
    }
    const sign = raw[0];
    const content = raw.slice(1);
    if (sign === '+') lines.push({ type: 'add', newNo: newNo++, content });
    else if (sign === '-') lines.push({ type: 'del', oldNo: oldNo++, content });
    else lines.push({ type: 'ctx', oldNo: oldNo++, newNo: newNo++, content });
  }
  // rewrite "@@ -a,b +c,d @@" with real counts
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i];
    if (h.type !== 'hunk') continue;
    let o = 0;
    let n = 0;
    for (let j = i + 1; j < lines.length && lines[j].type !== 'hunk'; j++) {
      if (lines[j].type !== 'add') o++;
      if (lines[j].type !== 'del') n++;
    }
    const oldStart = change === 'added' ? 0 : h.oldNo;
    h.content = `@@ -${oldStart},${o} +${h.newNo},${n} @@${h.content}`;
    delete h.oldNo;
    delete h.newNo;
  }
  return { path, change, lines };
}

/** Index range of the lines between the first line containing `from` and the next containing `to`. */
function range(file: DiffFile, from: string, to = from): { path: string; from: number; to: number } {
  const a = file.lines.findIndex((l) => l.type !== 'hunk' && l.content.includes(from));
  const b = file.lines.findIndex((l, i) => i >= a && l.type !== 'hunk' && l.content.includes(to));
  if (a < 0 || b < 0) throw new Error(`range not found in ${file.path}: ${from} → ${to}`);
  return { path: file.path, from: a, to: b };
}

// --- PR #56 Header responsive (Juan)
const headerFile56 = diff('src/components/Header.tsx', 'modified', `
@@ -1,22 +1,1 @@
-import { Link } from 'react-router-dom';
+import { useEffect, useState } from 'react';
+import { Link } from 'react-router-dom';
+import { Menu, X } from 'lucide-react';
 import { SearchBar } from './SearchBar';
 import { Logo } from './Logo';
+import { useMediaQuery } from '../hooks/useMediaQuery';
 import '../styles/header.css';

 export function Header() {
+  const isMobile = useMediaQuery('(max-width: 767px)');
+  const [open, setOpen] = useState(false);
+
+  useEffect(() => {
+    if (!open) return;
+    const onKey = (e: KeyboardEvent) => {
+      if (e.key === 'Escape') setOpen(false);
+    };
+    window.addEventListener('keydown', onKey);
+    return () => window.removeEventListener('keydown', onKey);
+  }, [open]);
+
   return (
     <header className="header">
       <Logo />
-      <nav className="header__links">
-        <Link to="/">Inicio</Link>
-        <Link to="/peliculas">Películas</Link>
-        <Link to="/favoritos">Favoritos</Link>
-      </nav>
-      <SearchBar />
+      {!isMobile && <SearchBar />}
+      {isMobile ? (
+        <button
+          className="header__toggle"
+          onClick={() => setOpen(!open)}
+        >
+          {open ? <X /> : <Menu />}
+        </button>
+      ) : (
+        <nav className="header__links">
+          <Link to="/">Inicio</Link>
+          <Link to="/peliculas">Películas</Link>
+          <Link to="/favoritos">Favoritos</Link>
+        </nav>
+      )}
+      {isMobile && open && (
+        <nav className="header__drawer">
+          <Link to="/" onClick={() => setOpen(false)}>Inicio</Link>
+          <Link to="/peliculas" onClick={() => setOpen(false)}>Películas</Link>
+          <Link to="/favoritos" onClick={() => setOpen(false)}>Favoritos</Link>
+        </nav>
+      )}
     </header>
   );
 }
`);

const hookFile56 = diff('src/hooks/useMediaQuery.ts', 'added', `
@@ -0,0 +1,1 @@
+import { useEffect, useState } from 'react';
+
+export function useMediaQuery(query: string): boolean {
+  const [matches, setMatches] = useState(
+    () => window.matchMedia(query).matches,
+  );
+
+  useEffect(() => {
+    const media = window.matchMedia(query);
+    const onChange = () => setMatches(media.matches);
+    media.addEventListener('change', onChange);
+    return () => media.removeEventListener('change', onChange);
+  }, [query]);
+
+  return matches;
+}
`);

const cssFile56 = diff('src/styles/header.css', 'modified', `
@@ -1,12 +1,1 @@
 .header {
   display: flex;
   align-items: center;
   gap: 24px;
   padding: 16px 32px;
+  position: relative;
 }

 .header__links {
   display: flex;
   gap: 20px;
 }
+
+.header__toggle {
+  margin-left: auto;
+  background: none;
+  border: 0;
+  color: inherit;
+  padding: 8px;
+}
+
+.header__drawer {
+  position: absolute;
+  top: 100%;
+  right: 0;
+  width: 240px;
+  display: flex;
+  flex-direction: column;
+  gap: 12px;
+  padding: 16px;
+  background: var(--surface);
+}
+
+@media (max-width: 767px) {
+  .header {
+    padding: 12px 16px;
+  }
+}
`);

// --- PR #58 Nav mobile (Sofi)
const navFile58 = diff('src/components/Nav.tsx', 'added', `
@@ -0,0 +1,1 @@
+import { NavLink } from 'react-router-dom';
+import { Home, Search, Heart } from 'lucide-react';
+import '../styles/nav.css';
+
+const ITEMS = [
+  { to: '/', label: 'Inicio', icon: Home },
+  { to: '/buscar', label: 'Buscar', icon: Search },
+  { to: '/favoritos', label: 'Favoritos', icon: Heart },
+];
+
+export function BottomNav() {
+  return (
+    <nav className="bottom-nav" aria-label="Navegación principal">
+      {ITEMS.map(({ to, label, icon: Icon }) => (
+        <NavLink
+          key={to}
+          to={to}
+          end={to === '/'}
+          className={({ isActive }) =>
+            isActive ? 'bottom-nav__item is-active' : 'bottom-nav__item'
+          }
+        >
+          <Icon size={20} />
+          <span>{label}</span>
+        </NavLink>
+      ))}
+    </nav>
+  );
+}
`);

const headerFile58 = diff('src/components/Header.tsx', 'modified', `
@@ -8,13 +8,1 @@ export function Header() {
   return (
     <header className="header">
       <Logo />
-      <nav className="header__links">
-        <Link to="/">Inicio</Link>
-        <Link to="/peliculas">Películas</Link>
-        <Link to="/favoritos">Favoritos</Link>
-      </nav>
+      <nav className="header__links hide-mobile">
+        <Link to="/">Inicio</Link>
+        <Link to="/peliculas">Películas</Link>
+      </nav>
       <SearchBar />
     </header>
   );
`);

const appFile58 = diff('src/App.tsx', 'modified', `
@@ -1,18 +1,1 @@
 import { Routes, Route } from 'react-router-dom';
 import { Header } from './components/Header';
+import { BottomNav } from './components/Nav';
 import { HomePage } from './pages/HomePage';
 import { SearchPage } from './features/search/SearchPage';
 import { MoviePage } from './pages/MoviePage';

 export function App() {
   return (
     <>
       <Header />
-      <main>
+      <main className="with-bottom-nav">
         <Routes>
           <Route path="/" element={<HomePage />} />
           <Route path="/buscar" element={<SearchPage />} />
           <Route path="/pelicula/:id" element={<MoviePage />} />
         </Routes>
       </main>
+      <BottomNav />
     </>
   );
 }
`);

// --- PR #57 Filtro por género (Martin)
const genreFile57 = diff('src/features/search/GenreFilter.tsx', 'added', `
@@ -0,0 +1,1 @@
+import { GENRES } from '../../api/movies';
+
+interface Props {
+  selected: string[];
+  onChange: (genres: string[]) => void;
+}
+
+export function GenreFilter({ selected, onChange }: Props) {
+  const toggle = (genre: string) => {
+    onChange(
+      selected.includes(genre)
+        ? selected.filter((g) => g !== genre)
+        : [...selected, genre],
+    );
+  };
+
+  return (
+    <fieldset className="genre-filter">
+      <legend>Géneros</legend>
+      {GENRES.map((genre) => (
+        <label key={genre} className="genre-filter__chip">
+          <input
+            type="checkbox"
+            checked={selected.includes(genre)}
+            onChange={() => toggle(genre)}
+          />
+          {genre}
+        </label>
+      ))}
+    </fieldset>
+  );
+}
`);

const searchFile57 = diff('src/features/search/SearchPage.tsx', 'modified', `
@@ -1,20 +1,1 @@
 import { useEffect, useState } from 'react';
+import { useSearchParams } from 'react-router-dom';
 import { searchMovies, type Movie } from '../../api/movies';
 import { MovieGrid } from '../../components/MovieGrid';
+import { GenreFilter } from './GenreFilter';

 export function SearchPage() {
-  const [query, setQuery] = useState('');
+  const [params, setParams] = useSearchParams();
+  const query = params.get('q') ?? '';
+  const genres = params.get('generos')?.split(',').filter(Boolean) ?? [];
   const [movies, setMovies] = useState<Movie[]>([]);

   useEffect(() => {
-    searchMovies(query).then(setMovies);
-  }, [query]);
+    searchMovies(query, genres).then(setMovies);
+  }, [query, genres.join(',')]);
+
+  const update = (key: string, value: string) => {
+    const next = new URLSearchParams(params);
+    if (value) next.set(key, value);
+    else next.delete(key);
+    setParams(next);
+  };

   return (
     <section className="search-page">
-      <input value={query} onChange={(e) => setQuery(e.target.value)} />
-      <MovieGrid movies={movies} />
+      <input value={query} onChange={(e) => update('q', e.target.value)} />
+      <GenreFilter
+        selected={genres}
+        onChange={(next) => update('generos', next.join(','))}
+      />
+      {movies.length === 0 ? (
+        <p className="search-page__empty">No encontramos películas.</p>
+      ) : (
+        <MovieGrid movies={movies} />
+      )}
     </section>
   );
 }
`);

const apiFile57 = diff('src/api/movies.ts', 'modified', `
@@ -1,16 +1,1 @@
 const API = import.meta.env.VITE_API_URL;

+export const GENRES = [
+  'Acción', 'Comedia', 'Drama', 'Terror', 'Ciencia ficción', 'Animación',
+];
+
 export interface Movie {
   id: number;
   title: string;
   year: number;
+  genres: string[];
   poster: string;
 }

-export async function searchMovies(query: string): Promise<Movie[]> {
-  const res = await fetch(\`\${API}/movies?q=\${encodeURIComponent(query)}\`);
+export async function searchMovies(
+  query: string,
+  genres: string[] = [],
+): Promise<Movie[]> {
+  const params = new URLSearchParams({ q: query });
+  if (genres.length) params.set('genres', genres.join(','));
+  const res = await fetch(\`\${API}/movies?\${params}\`);
   if (!res.ok) throw new Error('No se pudo buscar');
   return res.json();
 }
`);

// --- PR #54 Base del login (Ana)
const loginFile54 = diff('src/features/auth/LoginForm.tsx', 'added', `
@@ -0,0 +1,1 @@
+import { useState, type FormEvent } from 'react';
+import { login } from './session';
+
+export function LoginForm() {
+  const [email, setEmail] = useState('');
+  const [password, setPassword] = useState('');
+  const [error, setError] = useState<string | null>(null);
+
+  const valid = /\\S+@\\S+\\.\\S+/.test(email) && password.length >= 8;
+
+  async function onSubmit(e: FormEvent) {
+    e.preventDefault();
+    setError(null);
+    try {
+      await login(email, password);
+    } catch (err) {
+      setError((err as Error).message);
+    }
+  }
+
+  return (
+    <form onSubmit={onSubmit} className="login-form">
+      <label>
+        Email
+        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
+      </label>
+      <label>
+        Contraseña
+        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
+      </label>
+      <button disabled={!valid}>Iniciar sesión</button>
+      {error && <p role="alert" className="login-form__error">{error}</p>}
+    </form>
+  );
+}
`);

const sessionFile54 = diff('src/features/auth/session.ts', 'added', `
@@ -0,0 +1,1 @@
+const KEY = 'cinematch.session';
+
+export async function login(email: string, password: string) {
+  const res = await fetch('/api/login', {
+    method: 'POST',
+    headers: { 'Content-Type': 'application/json' },
+    body: JSON.stringify({ email, password }),
+  });
+  if (!res.ok) throw new Error('Email o contraseña incorrectos');
+  const session = await res.json();
+  localStorage.setItem(KEY, JSON.stringify(session));
+  return session;
+}
+
+export function currentSession() {
+  const raw = localStorage.getItem(KEY);
+  return raw ? JSON.parse(raw) : null;
+}
`);

// --- PR #53 Búsqueda por título (Martin, ya mergeada)
const searchBar53 = diff('src/components/SearchBar.tsx', 'modified', `
@@ -1,9 +1,1 @@
-export function SearchBar() {
-  return <input placeholder="Buscar" />;
-}
+import { useNavigate } from 'react-router-dom';
+
+export function SearchBar() {
+  const navigate = useNavigate();
+  return (
+    <input
+      placeholder="Buscar películas"
+      onChange={(e) => navigate(\`/buscar?q=\${encodeURIComponent(e.target.value)}\`)}
+    />
+  );
+}
`);

const mark = (
  id: string,
  r: { path: string; from: number; to: number },
  requirementId: string,
  verdict: CodeMark['verdict'],
  comment: string,
): CodeMark => ({ id, ...r, requirementId, verdict, comment });

export const pullRequests: PullRequest[] = [
  {
    id: 56,
    title: 'Header responsive',
    authorId: 'juan',
    ticketId: 'TP6-41',
    branch: 'tp6-41-header-responsive',
    base: 'main',
    openedAt: ago(60 * 5 + 10),
    waitingSince: ago(60 * 5),
    reviewerIds: ['martin'],
    status: 'esperando_review',
    clashesWith: [58],
    clashFiles: ['src/components/Header.tsx'],
    blocksTickets: [],
    checks: [
      { name: 'Build', status: 'ok' },
      { name: 'Tests', status: 'ok' },
      { name: 'Headway · choques', status: 'fail' },
    ],
    additions: 0,
    deletions: 0,
    description:
      'Agrego un menú hamburguesa para mobile y un hook useMediaQuery. En desktop queda igual que antes.',
    files: [headerFile56, cssFile56, hookFile56],
    reviews: [],
  },
  {
    id: 58,
    title: 'Nav mobile',
    authorId: 'sofi',
    ticketId: 'TP6-43',
    branch: 'tp6-43-nav-mobile',
    base: 'main',
    openedAt: ago(60 * 3 + 5),
    waitingSince: ago(60 * 3),
    reviewerIds: ['martin'],
    status: 'esperando_review',
    clashesWith: [56],
    clashFiles: ['src/components/Header.tsx'],
    blocksTickets: [],
    checks: [
      { name: 'Build', status: 'ok' },
      { name: 'Tests', status: 'running' },
      { name: 'Headway · choques', status: 'fail' },
    ],
    additions: 0,
    deletions: 0,
    description: 'Barra de navegación inferior para mobile. Saco "Favoritos" del header porque pasa a la barra.',
    files: [navFile58, headerFile58, appFile58],
    reviews: [],
  },
  {
    id: 54,
    title: 'Base del login',
    authorId: 'ana',
    ticketId: 'TP6-35',
    branch: 'tp6-35-login-base',
    base: 'main',
    openedAt: ago(60 * 20 + 30),
    waitingSince: ago(60 * 20),
    reviewerIds: ['juan'],
    status: 'esperando_review',
    clashesWith: [],
    clashFiles: [],
    blocksTickets: ['TP6-38'],
    checks: [
      { name: 'Build', status: 'ok' },
      { name: 'Tests', status: 'ok' },
      { name: 'Headway · choques', status: 'ok' },
    ],
    additions: 0,
    deletions: 0,
    description: 'Formulario de login y guardado de sesión en localStorage. Es la base para Login con Google (TP6-38).',
    files: [loginFile54, sessionFile54],
    reviews: [],
  },
  {
    id: 57,
    title: 'Filtro por género',
    authorId: 'martin',
    ticketId: 'TP6-42',
    branch: 'tp6-42-filtro-genero',
    base: 'main',
    openedAt: ago(60 * 18),
    waitingSince: ago(60 * 18),
    reviewerIds: ['ana'],
    status: 'cambios_pedidos',
    clashesWith: [],
    clashFiles: [],
    blocksTickets: ['TP6-45'],
    checks: [
      { name: 'Build', status: 'ok' },
      { name: 'Tests', status: 'ok' },
      { name: 'Headway · choques', status: 'ok' },
    ],
    additions: 0,
    deletions: 0,
    description: 'Filtro por género con checkboxes. Los géneros quedan en la URL para poder compartir la búsqueda.',
    files: [searchFile57, genreFile57, apiFile57],
    reviews: [
      {
        id: 'rv-57-1',
        reviewerId: 'ana',
        decision: 'cambios',
        comment: 'Muy bien encaminado. Faltan el botón para limpiar filtros y el debounce; con eso lo apruebo.',
        requirementVerdicts: {
          'TP6-42-r1': 'cumple',
          'TP6-42-r2': 'cumple',
          'TP6-42-r3': 'cambios',
          'TP6-42-r4': 'no_cumple',
        },
        marks: [
          mark('m1', range(genreFile57, 'const toggle', '};'), 'TP6-42-r1', 'cumple', 'El toggle soporta varios géneros a la vez. 👌'),
          mark('m2', range(searchFile57, 'const update', 'setParams(next);'), 'TP6-42-r2', 'cumple', 'Se guarda en ?generos= y se puede compartir el link.'),
          mark('m3', range(searchFile57, '{movies.length === 0 ?', 'No encontramos películas'), 'TP6-42-r3', 'cambios', 'Está el estado vacío pero falta el botón "Limpiar filtros" que pide el ticket.'),
          mark('m4', range(searchFile57, 'searchMovies(query, genres)', '}, [query, genres'), 'TP6-42-r4', 'no_cumple', 'Se dispara una request por cada click. Falta el debounce de 300 ms.'),
        ],
        submittedAt: ago(120),
      },
    ],
  },
  {
    id: 53,
    title: 'Búsqueda por título',
    authorId: 'martin',
    ticketId: 'TP6-39',
    branch: 'tp6-39-busqueda-titulo',
    base: 'main',
    openedAt: ago(60 * 30),
    waitingSince: ago(60 * 30),
    reviewerIds: ['juan'],
    status: 'mergeada',
    clashesWith: [],
    clashFiles: [],
    blocksTickets: [],
    checks: [
      { name: 'Build', status: 'ok' },
      { name: 'Tests', status: 'ok' },
      { name: 'Headway · choques', status: 'ok' },
    ],
    additions: 0,
    deletions: 0,
    description: 'Búsqueda por título desde el header.',
    files: [searchBar53],
    reviews: [
      {
        id: 'rv-53-1',
        reviewerId: 'juan',
        decision: 'aprobar',
        comment: 'Todo ok, mergeo.',
        requirementVerdicts: { 'TP6-39-r1': 'cumple', 'TP6-39-r2': 'cumple' },
        marks: [
          mark('m5', range(searchBar53, 'onChange={(e) => navigate'), 'TP6-39-r1', 'cumple', 'Navega a /buscar mientras escribís.'),
        ],
        submittedAt: ago(60 * 22),
      },
    ],
  },
];

// additions / deletions straight from the diffs
for (const pr of pullRequests) {
  pr.additions = pr.files.reduce((n, f) => n + f.lines.filter((l) => l.type === 'add').length, 0);
  pr.deletions = pr.files.reduce((n, f) => n + f.lines.filter((l) => l.type === 'del').length, 0);
}

// ---------------------------------------------------------------------------
// Live team state
// ---------------------------------------------------------------------------

export const presence: Presence[] = [
  { personId: 'juan', state: 'editando', branch: 'tp6-41-header-responsive', files: ['Header.tsx'], since: ago(4) },
  { personId: 'sofi', state: 'editando', branch: 'tp6-43-nav-mobile', files: ['Header.tsx', 'Nav.tsx'], since: ago(12) },
  { personId: 'ana', state: 'editando', branch: 'tp6-47-favoritos', files: ['Favorites.tsx'], since: ago(25) },
];

export const activity: ActivityItem[] = [
  { at: ago(120), kind: 'review', text: 'Ana revisó tu PR #57 y pidió cambios en 2 de 4 requisitos' },
  { at: ago(185), kind: 'clash', text: 'Sofi abrió PR #58 · choca con #56 en Header.tsx' },
  { at: ago(250), kind: 'branch', text: 'Ana empezó TP6-47 Favoritos' },
  { at: ago(310), kind: 'pr', text: 'Juan abrió PR #56 Header responsive' },
  { at: ago(60 * 18), kind: 'pr', text: 'Martin abrió PR #57 Filtro por género' },
  { at: ago(60 * 20), kind: 'review', text: 'PR #54 de Ana quedó esperando review de Juan' },
  { at: ago(60 * 22), kind: 'merge', text: 'PR #53 de Martin se mergeó a main' },
];

export const branches: Branch[] = [
  { name: 'main', note: '4 merges este sprint', clash: false, startDay: 0, commits: [0.3, 1.2, 2.1, 3.0, 4.0], files: [] },
  {
    name: 'tp6-35-login-base',
    personId: 'ana',
    ticketId: 'TP6-35',
    prId: 54,
    note: 'PR #54 · sin review hace 20 h',
    clash: false,
    startDay: 1,
    commits: [1.5, 2.5, 3.4],
    files: ['LoginForm.tsx', 'session.ts'],
  },
  {
    name: 'tp6-41-header-responsive',
    personId: 'juan',
    ticketId: 'TP6-41',
    prId: 56,
    note: 'PR #56 · choca con #58',
    clash: true,
    startDay: 0.6,
    commits: [1.0, 3.2, 4.7],
    files: ['Header.tsx', 'header.css', 'useMediaQuery.ts'],
  },
  {
    name: 'tp6-43-nav-mobile',
    personId: 'sofi',
    ticketId: 'TP6-43',
    prId: 58,
    note: 'PR #58 · choca con #56',
    clash: true,
    startDay: 2.2,
    commits: [3.0, 4.2, 4.8],
    files: ['Nav.tsx', 'Header.tsx', 'App.tsx'],
  },
  {
    name: 'tp6-42-filtro-genero',
    personId: 'martin',
    ticketId: 'TP6-42',
    prId: 57,
    note: 'PR #57 · cambios pedidos',
    clash: false,
    startDay: 3.1,
    commits: [3.5, 4.0],
    files: ['GenreFilter.tsx', 'SearchPage.tsx', 'movies.ts'],
  },
  {
    name: 'tp6-47-favoritos',
    personId: 'ana',
    ticketId: 'TP6-47',
    note: 'en curso · sin PR',
    clash: false,
    startDay: 4.4,
    commits: [4.85],
    files: ['Favorites.tsx'],
  },
];

export const treeDays = ['lun 14', 'mar 15', 'mié 16', 'jue 17', 'vie 18', 'ahora'];
