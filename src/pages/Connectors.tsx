import { CheckCircle2, RefreshCw } from 'lucide-react';
import { post, timeAgo, useApi } from '../api';
import type { Connector } from '../types';
import { ErrorBox, PageSkeleton, useToast } from '../components/ui';
import { GithubIcon, LinearIcon, useSession } from '../components/Layout';

const BRINGS: Record<Connector['id'], string[]> = {
  linear: ['Tickets del sprint y su estado', 'Criterios de aceptación (los usás para revisar PRs)', 'Dependencias entre tickets'],
  github: ['Ramas abiertas y quién está commiteando', 'PRs, diffs y checks', 'Archivos en edición para detectar choques'],
};

export function Connectors() {
  const { data, error, setData } = useApi<Connector[]>('/connectors');
  const { session, setSession } = useSession();
  const toast = useToast();
  if (error) return <ErrorBox message={error} />;
  if (!data) return <PageSkeleton />;

  async function toggle(c: Connector) {
    const next = await post<Connector[]>(`/connectors/${c.id}/toggle`);
    setData(next);
    if (session) setSession({ ...session, connectors: next });
    toast(c.connected ? `${c.name} desconectado.` : `${c.name} conectado.`);
  }

  return (
    <div className="page">
      <header className="page-head">
        <div className="page-head__title">
          <h1>Conectores</h1>
          <span className="page-head__sub">De dónde saca Headway la información que ves</span>
        </div>
      </header>
      <div className="conn-grid">
        {data.map((c) => (
          <section key={c.id} className="card light card--pad stack" style={{ gap: 12 }}>
            <div className="row">
              <div className="connect-card__icon connect-card__icon--solid">
                {c.id === 'linear' ? <LinearIcon size={18} /> : <GithubIcon size={18} />}
              </div>
              <div>
                <div className="strong">{c.name}</div>
                <div className="small muted mono">{c.workspace}</div>
              </div>
              <span className="spacer" />
              {c.connected ? (
                <span className="pill pill--cumple">
                  <CheckCircle2 size={13} /> Conectado
                </span>
              ) : (
                <span className="pill pill--pendiente">Desconectado</span>
              )}
            </div>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
              {BRINGS[c.id].map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="row small muted">
              <RefreshCw size={13} /> Última sincronización {timeAgo(c.lastSync)}
              <span className="spacer" />
              <button className={`btn ${c.connected ? 'btn--outline-ink' : 'btn--primary'}`} onClick={() => toggle(c)}>
                {c.connected ? 'Desconectar' : 'Conectar'}
              </button>
            </div>
          </section>
        ))}
      </div>
      <p className="small muted">
        Los ítems “Conectado a” del menú lateral muestran estas conexiones: el punto verde indica que están sincronizando bien.
      </p>
    </div>
  );
}
