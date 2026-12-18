import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Crown, Dumbbell, HeartPulse, Home, Lock, Search, X } from 'lucide-react';
import type { Exercise, Modality } from '@vytrons/types';
import { EXERCISES, MODALITY_LABEL, isPremiumActive } from '@vytrons/core';
import { useStore } from '../store';
import { EmptyState, Modal, PageHeader } from '../components/ui';

const MOD_ICON: Record<Modality, typeof Dumbbell> = { musculacao: Dumbbell, cardio: HeartPulse, casa: Home };

export default function Library() {
  const { data } = useStore();
  const [search, setSearch] = useState('');
  const [modality, setModality] = useState<'all' | Modality>('all');
  const [group, setGroup] = useState('all');
  const [selected, setSelected] = useState<Exercise | null>(null);
  if (!data) return null;
  const premium = isPremiumActive(data.profile);

  const groups = useMemo(() => {
    const set = new Set(EXERCISES.filter((e) => modality === 'all' || e.modality === modality).map((e) => e.group));
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [modality]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (modality !== 'all' && ex.modality !== modality) return false;
      if (group !== 'all' && ex.group !== group) return false;
      if (q && !`${ex.name} ${ex.group} ${ex.equipment} ${ex.instructions}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, modality, group]);

  const locked = selected?.premium && !premium;

  return (
    <div className="anim-in">
      <PageHeader title="Biblioteca de exercícios" subtitle={`${EXERCISES.length} exercícios com instruções, equipamentos e cuidados.`} />

      <div className="relative mb-3">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-10" placeholder="Buscar por nome, grupo muscular ou equipamento" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar exercícios" />
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {(['all', 'musculacao', 'cardio', 'casa'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => { setModality(m); setGroup('all'); }}
            className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition ${modality === m ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted hover:text-ink'}`}
          >
            {m === 'all' ? 'Todas' : MODALITY_LABEL[m]}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <select className="input !w-auto min-w-[190px]" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Filtrar por grupo muscular">
          <option value="all">Todos os grupos</option>
          {groups.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <span className="text-[12.5px] text-muted">{list.length} {list.length === 1 ? 'exercício' : 'exercícios'}</span>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={BookOpen} title="Nenhum exercício encontrado" text="Tente outro termo de busca ou remova os filtros." action={<button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setModality('all'); setGroup('all'); }}>Limpar filtros</button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((ex) => {
            const Icon = MOD_ICON[ex.modality];
            const isLocked = ex.premium && !premium;
            return (
              <button key={ex.id} type="button" onClick={() => setSelected(ex)} className="card flex flex-col p-4 text-left transition hover:border-lime/40">
                <div className="flex items-start justify-between gap-2">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${isLocked ? 'bg-card2 text-muted' : 'bg-lime/10 text-lime'}`}>
                    <Icon size={19} />
                  </span>
                  {isLocked ? <span className="chip"><Lock size={11} /> Premium</span> : ex.premium ? <span className="chip chip-lime"><Crown size={11} /> Premium</span> : <span className="chip">{MODALITY_LABEL[ex.modality]}</span>}
                </div>
                <h3 className="mt-3 text-[14.5px] font-semibold leading-snug">{ex.name}</h3>
                <p className="mt-1 text-[12px] text-muted">{ex.group} · {ex.equipment}</p>
              </button>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected && !locked ? selected.name : 'Exercício Premium'} maxWidth="max-w-lg">
        {selected && (
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="chip chip-soft">{MODALITY_LABEL[selected.modality]}</span>
              <span className="chip">{selected.group}</span>
              <span className="chip">{selected.level === 'iniciante' ? 'Iniciante' : selected.level === 'intermediario' ? 'Intermediário' : 'Avançado'}</span>
            </div>
            {locked ? (
              <div className="mt-5 rounded-2xl border border-lime/30 bg-lime/[0.06] p-5 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-lime text-[#0b1006]"><Crown size={22} /></span>
                <h3 className="mt-3 text-base font-bold">Este exercício faz parte do Premium</h3>
                <p className="mt-1.5 text-[13px] text-muted">Assine o VYTRON Premium para desbloquear a biblioteca completa de treinos e exercícios exclusivos.</p>
                <Link to="/app/premium" className="btn btn-primary mt-4 w-full" onClick={() => setSelected(null)}>Conhecer o Premium</Link>
              </div>
            ) : (
              <>
                <h3 className="mt-4 text-lg font-bold">{selected.name}</h3>
                <p className="mt-0.5 text-[12.5px] text-muted">Equipamento: {selected.equipment}</p>
                <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed">
                  <div>
                    <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-lime">Como executar</div>
                    <p>{selected.instructions}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface px-3.5 py-3">
                    <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-warn">Cuidados importantes</div>
                    <p className="text-[13px] text-muted">{selected.tips}</p>
                  </div>
                </div>
                <Link to="/app/treinos/novo" className="btn btn-primary mt-5 w-full" onClick={() => setSelected(null)}>Usar em um novo treino</Link>
              </>
            )}
            <button type="button" className="btn btn-ghost mt-2 w-full" onClick={() => setSelected(null)} aria-label="Fechar detalhes"><X size={15} /> Fechar</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
