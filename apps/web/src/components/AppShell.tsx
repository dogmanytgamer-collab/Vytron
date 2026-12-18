import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, BookOpen, CalendarCheck, CircleHelp, ClipboardPlus, Crown, Droplets, Dumbbell, HeartPulse, History, Home, LogOut, Menu as MenuIcon, Plus, Settings as SettingsIcon, Timer, Trophy, User,
} from 'lucide-react';
import { fmtFullDate, fmtDateTime, isPremiumActive, todayISO } from '@vytrons/core';
import { markAllNotificationsRead, markNotificationRead, clearReadNotifications, logout, useStore } from '../store';
import { Logo, Modal } from './ui';

type NavItem = { to: string; label: string; icon: typeof Home; end?: boolean };

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Treinar',
    items: [
      { to: '/app', label: 'Início', icon: Home, end: true },
      { to: '/app/treinos', label: 'Treinos', icon: Dumbbell },
      { to: '/app/cardio', label: 'Cardio', icon: HeartPulse },
      { to: '/app/biblioteca', label: 'Biblioteca', icon: BookOpen },
      { to: '/app/ferramentas', label: 'Ferramentas', icon: Timer },
    ],
  },
  {
    title: 'Evoluir',
    items: [
      { to: '/app/disciplina', label: 'Disciplina', icon: CalendarCheck },
      { to: '/app/historico', label: 'Histórico', icon: History },
      { to: '/app/estatisticas', label: 'Estatísticas', icon: BarChart3 },
      { to: '/app/desafios', label: 'Desafios', icon: Trophy },
      { to: '/app/bem-estar', label: 'Bem-estar', icon: Droplets },
    ],
  },
  {
    title: 'Conta',
    items: [
      { to: '/app/premium', label: 'Premium', icon: Crown },
      { to: '/app/perfil', label: 'Perfil', icon: User },
      { to: '/app/ajuda', label: 'Central de ajuda', icon: CircleHelp },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg border border-lime/35 bg-lime/12 font-display font-extrabold uppercase text-lime"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export default function AppShell() {
  const { profile, data } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);

  if (!profile || !data) return null;
  const premium = isPremiumActive(profile);
  const unread = data.notifications.filter((n) => !n.read).length;
  const today = fmtFullDate(todayISO());
  const todayLabel = today.charAt(0).toUpperCase() + today.slice(1);
  const current = [...ALL_NAV].sort((a, b) => b.to.length - a.to.length).find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));
  const currentLabel = current?.label ?? 'Painel';

  const doLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-dvh bg-bg">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface md:flex">
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <NavLink to="/app" aria-label="VYTRON — Início">
            <Logo size={30} />
          </NavLink>
          <span className="mono-label rounded-md border border-line px-1.5 py-0.5 text-[9px] text-muted">v1.0</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Navegação principal">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="mb-5">
              <div className="mono-label px-3 pb-2 text-[9px] text-muted/75">{group.title}</div>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-semibold transition ${
                        isActive ? 'bg-lime text-[#0a1002]' : 'text-muted hover:bg-card hover:text-ink'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={17} strokeWidth={isActive ? 2.4 : 2} />
                        <span className="flex-1">{label}</span>
                        {to === '/app/premium' && !premium && (
                          <span className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider ${isActive ? 'bg-[#0a1002]/15 text-[#0a1002]' : 'bg-lime/15 text-lime'}`}>PRO</span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5">
            <Avatar name={profile.name} size={36} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold leading-tight">{profile.name}</div>
              <div className={`mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] ${premium ? 'text-lime' : 'text-muted'}`}>{premium ? 'Premium ativo' : 'Plano Free'}</div>
            </div>
            <NavLink to="/app/configuracoes" className="rounded-lg p-2 text-muted transition hover:bg-card2 hover:text-ink" aria-label="Configurações">
              <SettingsIcon size={16} />
            </NavLink>
          </div>
          <button type="button" onClick={doLogout} className="mt-1.5 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-card hover:text-danger">
            <LogOut size={16} /> Sair da conta
          </button>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col md:pl-64">
        {/* Topbar */}
        <header className="safe-top sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
            <div className="flex min-w-0 items-center gap-3 md:hidden">
              <Logo size={27} />
            </div>
            <div className="hidden min-w-0 md:block">
              <div className="mono-label text-[9.5px] text-muted">
                Painel <span className="mx-1.5 text-line-strong">/</span> <span className="text-lime">{currentLabel}</span>
              </div>
              <div className="mt-1 truncate text-[13.5px] font-semibold text-ink">
                {profile.name.split(' ')[0]}, bem-vindo de volta <span className="mx-1.5 text-line-strong">·</span> <span className="font-normal text-muted">{todayLabel}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NavLink to="/app/treinos/novo" className="btn btn-primary btn-sm hidden sm:inline-flex">
                <Plus size={16} strokeWidth={2.6} /> Novo treino
              </NavLink>
              <button type="button" onClick={() => setNotifOpen(true)} className="btn btn-ghost btn-icon relative" aria-label={`Notificações${unread ? ` (${unread} não lidas)` : ''}`}>
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-[5px] bg-lime px-1 font-mono text-[9px] font-bold text-[#0a1002]">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>
              <NavLink to="/app/perfil" aria-label="Abrir perfil" className="rounded-lg transition hover:opacity-85">
                <Avatar name={profile.name} size={36} />
              </NavLink>
            </div>
          </div>
        </header>

        <main className="mobile-nav-space mx-auto w-full max-w-[1240px] flex-1 px-4 pt-5 md:px-8 md:pt-7">
          <Outlet />
        </main>
      </div>

      {/* Navegação inferior mobile */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-xl md:hidden" aria-label="Navegação inferior">
        <div className="grid grid-cols-5 items-end px-2 pb-2 pt-2">
          <BottomLink to="/app" label="Início" icon={Home} end />
          <BottomLink to="/app/treinos" label="Treinos" icon={Dumbbell} />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              aria-label="Ações rápidas"
              className="-mt-7 flex size-13 h-[52px] w-[52px] items-center justify-center rounded-2xl border-4 border-bg bg-lime text-[#0a1002] shadow-[0_10px_30px_-8px_rgba(200,255,61,0.7)] active:scale-95"
            >
              <Plus size={24} strokeWidth={2.8} />
            </button>
          </div>
          <BottomLink to="/app/historico" label="Histórico" icon={History} />
          <button type="button" onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-1 rounded-lg py-1.5 text-muted" aria-label="Mais opções">
            <MenuIcon size={21} />
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em]">Mais</span>
          </button>
        </div>
      </nav>

      {/* Modal de notificações */}
      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notificações"
        footer={
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => markAllNotificationsRead()}>
              Marcar todas como lidas
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => clearReadNotifications()}>
              Limpar lidas
            </button>
          </div>
        }
      >
        {data.notifications.length === 0 ? (
          <div className="py-8 text-center">
            <Bell size={22} className="mx-auto mb-2 text-muted/60" />
            <p className="text-sm text-muted">Nenhuma notificação por enquanto.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {data.notifications.slice(0, 40).map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition ${n.read ? 'border-line bg-surface/50 hover:border-line-strong' : 'border-lime/30 bg-lime/[0.06] hover:border-lime/50'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[13.5px] font-semibold">{n.title}</span>
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-[3px] bg-lime" aria-label="Não lida" />}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{n.body}</p>
                  <span className="mono-label mt-2 block text-[9px] text-muted/70">{fmtDateTime(n.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {/* Menu "Mais" */}
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Navegar">
        <div className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mono-label mb-2 text-[9px] text-muted/75">{group.title}</div>
              <div className="grid grid-cols-3 gap-2">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMoreOpen(false)}
                    className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-2 py-3.5 text-center text-[12px] font-medium text-ink transition hover:border-lime/45"
                  >
                    <Icon size={19} className="text-lime" />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <NavLink to="/app/configuracoes" onClick={() => setMoreOpen(false)} className="btn btn-ghost btn-sm">
            <SettingsIcon size={15} /> Configurações
          </NavLink>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              setMoreOpen(false);
              doLogout();
            }}
          >
            <LogOut size={15} /> Sair da conta
          </button>
        </div>
      </Modal>

      {/* Ações rápidas (botão central) */}
      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title="Ações rápidas">
        <div className="space-y-2">
          {[
            { to: '/app/treinos/novo', label: 'Criar novo treino', desc: 'Monte uma rotina do zero ou use um modelo', icon: ClipboardPlus },
            { to: '/app/cardio', label: 'Registrar cardio', desc: 'Corrida, caminhada, ciclismo e mais', icon: HeartPulse },
            { to: '/app/bem-estar', label: 'Registrar bem-estar', desc: 'Água, sono e medidas corporais', icon: Droplets },
            { to: '/app/biblioteca', label: 'Explorar biblioteca', desc: 'Exercícios com instruções e dicas', icon: BookOpen },
          ].map(({ to, label, desc, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setQuickOpen(false)} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 transition hover:border-lime/45">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-lime/20 bg-lime/10 text-lime">
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-[12px] text-muted">{desc}</span>
              </span>
            </NavLink>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function BottomLink({ to, label, icon: Icon, end }: { to: string; label: string; icon: typeof Home; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `relative flex flex-col items-center gap-1 rounded-lg py-1.5 transition ${isActive ? 'text-lime' : 'text-muted'}`}
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -top-2 h-[3px] w-6 rounded-full bg-lime" aria-hidden="true" />}
          <Icon size={21} strokeWidth={isActive ? 2.4 : 2} />
          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em]">{label}</span>
        </>
      )}
    </NavLink>
  );
}
