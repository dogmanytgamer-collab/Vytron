import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Download, Menu, X } from 'lucide-react';
import { Logo } from '../components/ui';
import { ScrollProgress } from '../components/motion';
import { useStore } from '../store';

const LINKS = [
  { to: '/', label: 'Início', end: true },
  { to: '/funcionalidades', label: 'Funcionalidades' },
  { to: '/planos', label: 'Planos' },
  { to: '/baixar', label: 'Baixar' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/ajuda', label: 'Ajuda' },
];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { profile } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <ScrollProgress />
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-lg focus:bg-lime focus:px-4 focus:py-2 focus:font-semibold focus:text-[#0a1002]">
        Pular para o conteúdo
      </a>
      <header className="safe-top sticky top-0 z-40 border-b border-line bg-bg/92 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link to="/" aria-label="VYTRON — página inicial" className="rounded-lg">
            <Logo size={30} />
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegação do site">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `relative rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`
                }
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    {isActive && <span className="absolute inset-x-3.5 -bottom-[13px] h-[2px] bg-lime" aria-hidden="true" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            {profile ? (
              <>
                <Link to="/baixar" className="btn btn-ghost btn-sm">
                  <Download size={14} /> Baixar
                </Link>
                <Link to={profile.onboarded ? '/app' : '/onboarding'} className="btn btn-primary btn-sm">
                  Abrir o painel <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/entrar" className="btn btn-ghost btn-sm">
                  Entrar
                </Link>
                <Link to="/cadastro" className="btn btn-primary btn-sm">
                  Começar gratuitamente
                </Link>
              </>
            )}
          </div>
          <div className="lg:hidden">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label={open ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="anim-in border-t border-line bg-surface px-4 pb-4 pt-2 lg:hidden">
            <nav className="flex flex-col" aria-label="Menu móvel">
              {LINKS.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-3 text-[15px] font-medium ${isActive ? 'bg-lime/10 text-lime' : 'text-muted'}`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {profile ? (
                <Link to={profile.onboarded ? '/app' : '/onboarding'} onClick={() => setOpen(false)} className="btn btn-primary col-span-2">
                  Abrir o painel
                </Link>
              ) : (
                <>
                  <Link to="/entrar" onClick={() => setOpen(false)} className="btn btn-ghost">
                    Entrar
                  </Link>
                  <Link to="/cadastro" onClick={() => setOpen(false)} className="btn btn-primary">
                    Começar grátis
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <div id="conteudo" className="flex-1">
        <Outlet />
      </div>

      <footer className="relative overflow-hidden border-t border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-8 pt-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6">
          <div>
            <Logo size={32} />
            <p className="mt-5 max-w-xs text-[13.5px] leading-relaxed text-muted">
              A evolução não acontece em um único treino. Ela é construída com consistência, disciplina e compromisso com seus objetivos.
            </p>
            <p className="mono-label mt-5 text-[9.5px] text-lime">Discipline. Evolve. Dominate.</p>
          </div>
          <FooterCol
            title="Produto"
            links={[
              { to: '/funcionalidades', label: 'Funcionalidades' },
              { to: '/planos', label: 'Planos e preços' },
              { to: '/baixar', label: 'Baixar o app' },
              { to: '/cadastro', label: 'Criar conta' },
              { to: '/entrar', label: 'Entrar' },
            ]}
          />
          <FooterCol
            title="VYTRON"
            links={[
              { to: '/sobre', label: 'Sobre o VYTRON' },
              { to: '/ajuda', label: 'Central de ajuda' },
              { to: '/baixar', label: 'Windows, Linux, Android e Web' },
              { to: '/ajuda', label: 'Contato e suporte' },
            ]}
          />
          <FooterCol
            title="Legal"
            links={[
              { to: '/termos', label: 'Termos de uso' },
              { to: '/privacidade', label: 'Política de privacidade' },
              { to: '/cookies', label: 'Política de cookies' },
              { to: '/planos', label: 'Informações sobre assinaturas' },
            ]}
          />
        </div>

        <div className="pointer-events-none mx-auto w-full max-w-6xl select-none px-4 md:px-6" aria-hidden="true">
          <div className="display truncate text-[clamp(5rem,17vw,13.5rem)] leading-[0.72] text-line-strong/45">VYTRON</div>
        </div>

        <div className="relative border-t border-line">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-[11.5px] text-muted md:flex-row md:items-center md:px-6">
            <span>© {new Date().getFullYear()} VYTRON. Todos os direitos reservados.</span>
            <span className="max-w-2xl md:text-right">O VYTRON é uma ferramenta de acompanhamento fitness e não substitui orientação médica ou profissional de educação física.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <h3 className="mono-label mb-4 text-[9.5px] text-ink">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((l, i) => (
          <li key={i}>
            <Link to={l.to} className="text-[13.5px] text-muted transition hover:text-lime">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
