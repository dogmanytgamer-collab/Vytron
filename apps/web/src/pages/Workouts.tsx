import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Copy, Crown, Dumbbell, HeartPulse, Home, Lock, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import type { Modality, Workout } from '@vytrons/types';
import { FREE_CUSTOM_LIMIT, MODALITY_LABEL, TEMPLATES, isPremiumActive, templateToWorkout } from '@vytrons/core';
import { deleteWorkout, duplicateWorkout, saveWorkout, useStore } from '../store';
import { EmptyState, PageHeader, Tabs, toast } from '../components/ui';

export function estimateWorkoutDuration(w: Workout): number {
  const tpl = w.templateId ? TEMPLATES.find((t) => t.id === w.templateId) : undefined;
  if (tpl) return tpl.durationMin * 60;
  if (w.modality === 'cardio') return w.exercises.reduce((a, ex) => a + parseRepsAsMinutes(ex.reps) * ex.sets, 0) * 60 || 1200;
  return w.exercises.reduce((a, ex) => a + ex.sets * (40 + ex.restSec), 0);
}

function parseRepsAsMinutes(reps: number): number {
  return reps > 60 ? reps : 1;
}

const MOD_ICON: Record<Modality, typeof Dumbbell> = { musculacao: Dumbbell, cardio: HeartPulse, casa: Home };

export default function Workouts() {
  const { data } = useStore();
  const [tab, setTab] = useState<'meus' | 'modelos'>('meus');
  const [filter, setFilter] = useState<'all' | Modality>('all');
  const navigate = useNavigate();
  if (!data) return null;
  const { profile, workouts } = data;
  const premium = isPremiumActive(profile);

  const templates = useMemo(() => TEMPLATES.filter((t) => filter === 'all' || t.modality === filter), [filter]);

  function useTemplate(tplId: string) {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    if (tpl.premium && !premium) {
      toast('Este modelo é exclusivo do plano Premium.', 'err');
      navigate('/app/premium');
      return;
    }
    const res = saveWorkout(templateToWorkout(tpl));
    if (res.error === 'limit') {
      toast(`O plano Free permite até ${FREE_CUSTOM_LIMIT} rotinas personalizadas. Assine o Premium para criar mais.`, 'err');
      return;
    }
    toast('Modelo adicionado aos seus treinos.');
    setTab('meus');
  }

  return (
    <div className="anim-in">
      <PageHeader
        title="Treinos"
        subtitle="Crie suas rotinas ou comece por um modelo pronto."
        action={
          <Link to="/app/treinos/novo" className="btn btn-primary btn-sm">
            <Plus size={16} /> Novo treino
          </Link>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'meus', label: 'Meus treinos', count: workouts.length },
          { value: 'modelos', label: 'Modelos de treino', count: TEMPLATES.length },
        ]}
      />

      {tab === 'meus' && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted">
            <span>
              {premium ? 'Rotinas personalizadas ilimitadas no Premium.' : `Plano Free: ${workouts.length} de ${FREE_CUSTOM_LIMIT} rotinas personalizadas.`}
            </span>
            {!premium && workouts.length >= FREE_CUSTOM_LIMIT && (
              <Link to="/app/premium" className="font-semibold text-lime">Desbloquear ilimitadas</Link>
            )}
          </div>
          {workouts.length === 0 ? (
            <EmptyState
              icon={Dumbbell}
              title="Você ainda não criou treinos"
              text="Monte sua primeira rotina escolhendo a modalidade, os exercícios, as séries e o descanso. Ou use um modelo pronto na aba Modelos."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link to="/app/treinos/novo" className="btn btn-primary btn-sm"><Plus size={15} /> Criar treino</Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('modelos')}>Ver modelos</button>
                </div>
              }
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {workouts.map((w) => {
                const Icon = MOD_ICON[w.modality];
                const duration = estimateWorkoutDuration(w);
                return (
                  <article key={w.id} className="card p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime/10 text-lime"><Icon size={20} /></span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[15px] font-semibold">{w.name}</h3>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <span className="chip chip-soft">{MODALITY_LABEL[w.modality]}</span>
                          <span className="chip">{w.exercises.length} exercícios</span>
                          <span className="chip"><Clock size={11} /> {Math.max(1, Math.round(duration / 60))} min</span>
                        </div>
                      </div>
                    </div>
                    {w.notes && <p className="mt-2.5 line-clamp-2 text-[12.5px] text-muted">{w.notes}</p>}
                    <div className="mt-4 flex items-center gap-2">
                      <Link to={`/app/sessao/${w.id}`} className="btn btn-primary btn-sm flex-1">
                        <Play size={15} fill="currentColor" /> Iniciar
                      </Link>
                      <Link to={`/app/treinos/${w.id}/editar`} className="btn btn-ghost btn-icon" aria-label={`Editar ${w.name}`}>
                        <Pencil size={16} />
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        aria-label={`Duplicar ${w.name}`}
                        onClick={() => {
                          const res = duplicateWorkout(w.id);
                          if (res.error === 'limit') toast(`Limite de ${FREE_CUSTOM_LIMIT} rotinas no plano Free.`, 'err');
                          else toast('Treino duplicado.');
                        }}
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon text-danger"
                        aria-label={`Excluir ${w.name}`}
                        onClick={() => {
                          if (window.confirm(`Excluir o treino "${w.name}"? O histórico de sessões já realizadas será mantido.`)) {
                            deleteWorkout(w.id);
                            toast('Treino excluído.');
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'modelos' && (
        <>
          <Tabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: 'all', label: 'Todos' },
              { value: 'musculacao', label: 'Musculação' },
              { value: 'cardio', label: 'Cardio' },
              { value: 'casa', label: 'Em casa' },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((t) => {
              const Icon = MOD_ICON[t.modality];
              const locked = t.premium && !premium;
              return (
                <article key={t.id} className="card flex flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${locked ? 'bg-card2 text-muted' : 'bg-lime/10 text-lime'}`}>
                      <Icon size={19} />
                    </span>
                    {locked ? <span className="chip"><Lock size={11} /> Premium</span> : t.premium ? <span className="chip chip-lime"><Crown size={11} /> Premium</span> : <span className="chip">Free</span>}
                  </div>
                  <h3 className="mt-3 text-[15px] font-semibold leading-snug">{t.name}</h3>
                  <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-muted">{t.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="chip">{MODALITY_LABEL[t.modality]}</span>
                    <span className="chip"><Clock size={11} /> {t.durationMin} min</span>
                    <span className="chip">{t.exercises.length} exercícios</span>
                  </div>
                  <button type="button" onClick={() => useTemplate(t.id)} className={`btn mt-4 w-full ${locked ? 'btn-dark' : 'btn-primary'} btn-sm`}>
                    {locked ? <><Lock size={14} /> Desbloquear no Premium</> : <>Usar modelo</>}
                  </button>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
