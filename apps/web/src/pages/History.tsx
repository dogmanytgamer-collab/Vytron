import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Dumbbell, Flame, HeartPulse, History as HistoryIcon, Home, Search, Trash2 } from 'lucide-react';
import type { Modality, WorkoutSession } from '@vytrons/types';
import { MODALITY_LABEL, addDays, calcPace, fmtDateTime, fmtDuration, fmtKm, fmtMinutes, relativeDay, todayISO, toISO } from '@vytrons/core';
import { deleteSession, toast, useStore } from '../store';
import { EmptyState, Modal, PageHeader } from '../components/ui';

const MOD_ICON: Record<Modality, typeof Dumbbell> = { musculacao: Dumbbell, cardio: HeartPulse, casa: Home };

export default function HistoryPage() {
  const { data } = useStore();
  const [period, setPeriod] = useState<'all' | '7' | '30' | '90'>('all');
  const [modality, setModality] = useState<'all' | Modality>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<WorkoutSession | null>(null);

  const list = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const minDay = period === 'all' ? null : addDays(todayISO(), -Number(period));
    return data.sessions.filter((s) => {
      const day = toISO(new Date(s.finishedAt));
      if (minDay && day < minDay) return false;
      if (modality !== 'all' && s.modality !== modality) return false;
      if (q) {
        const names = [s.name, ...(s.exercises?.map((e) => e.name) ?? []), s.cardio?.activity ?? ''].join(' ').toLowerCase();
        if (!names.includes(q)) return false;
      }
      return true;
    });
  }, [data, period, modality, query]);

  if (!data) return null;

  const grouped = new Map<string, WorkoutSession[]>();
  for (const s of list) {
    const day = toISO(new Date(s.finishedAt));
    grouped.set(day, [...(grouped.get(day) ?? []), s]);
  }

  return (
    <div className="anim-in">
      <PageHeader
        title="Histórico"
        subtitle="Todas as sessões registradas, com filtros por período, modalidade e atividade."
        action={<Link to="/app/cardio" className="btn btn-primary btn-sm"><HeartPulse size={15} /> Registrar cardio</Link>}
      />

      <div className="card mb-4 space-y-3 p-4">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Buscar por treino ou exercício" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar no histórico" />
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            ['all', 'Todo o período'],
            ['7', 'Últimos 7 dias'],
            ['30', 'Últimos 30 dias'],
            ['90', 'Últimos 90 dias'],
          ] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setPeriod(v)} className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${period === v ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'musculacao', 'cardio', 'casa'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setModality(m)} className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${modality === m ? 'border-lime bg-lime/15 text-lime' : 'border-line text-muted'}`}>
              {m === 'all' ? 'Todas as modalidades' : MODALITY_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title={data.sessions.length === 0 ? 'Seu histórico está vazio' : 'Nenhuma sessão encontrada'}
          text={data.sessions.length === 0 ? 'Conclua um treino ou registre uma atividade de cardio para vê-la aqui.' : 'Ajuste os filtros ou o termo de busca.'}
          action={<Link to="/app/treinos" className="btn btn-primary btn-sm">Ir para treinos</Link>}
        />
      ) : (
        <div className="space-y-6">
          {[...grouped.entries()].map(([day, sessions]) => (
            <div key={day}>
              <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted">{relativeDay(day + 'T12:00:00')} · {day.split('-').reverse().join('/')}</h2>
              <div className="space-y-2">
                {sessions.map((s) => {
                  const Icon = MOD_ICON[s.modality];
                  const sets = s.exercises?.reduce((a, e) => a + e.sets.length, 0) ?? 0;
                  return (
                    <button key={s.id} type="button" onClick={() => setSelected(s)} className="card flex w-full items-center gap-3 p-4 text-left transition hover:border-lime/40">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime/10 text-lime"><Icon size={20} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{s.name}</span>
                        <span className="mt-0.5 block truncate text-[12px] text-muted">
                          {s.modality === 'cardio' ? `${fmtMinutes(s.durationSec)}${s.cardio?.distanceKm ? ` · ${fmtKm(s.cardio.distanceKm)}` : ''}` : `${sets} séries · ${fmtMinutes(s.durationSec)}`} · {s.caloriesEst} kcal
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="chip">{MODALITY_LABEL[s.modality]}</span>
                        <span className="mt-1 block text-[11px] font-semibold text-lime">+{s.points} pts</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name ?? 'Sessão'} maxWidth="max-w-lg">
        {selected && (
          <div>
            <div className="flex flex-wrap gap-2">
              <span className="chip chip-soft">{MODALITY_LABEL[selected.modality]}</span>
              <span className="chip"><Clock size={11} /> {fmtDuration(selected.durationSec)}</span>
              <span className="chip"><Flame size={11} /> {selected.caloriesEst} kcal</span>
              <span className="chip chip-lime">+{selected.points} pts</span>
            </div>
            <p className="mt-3 text-[12px] text-muted">Concluído em {fmtDateTime(selected.finishedAt)}</p>

            {selected.modality === 'cardio' && selected.cardio && (
              <div className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
                <Detail label="Atividade" value={selected.cardio.activity} />
                <Detail label="Duração" value={fmtDuration(selected.cardio.durationSec)} />
                <Detail label="Distância" value={selected.cardio.distanceKm ? fmtKm(selected.cardio.distanceKm) : 'Não informada'} />
                <Detail label="Ritmo médio" value={selected.cardio.pace || (selected.cardio.distanceKm ? calcPace(selected.cardio.distanceKm, selected.cardio.durationSec) : '—')} />
                <Detail label="Velocidade média" value={selected.cardio.speedKmh ? `${selected.cardio.speedKmh.toFixed(1).replace('.', ',')} km/h` : '—'} />
                <Detail label="Calorias" value={`${selected.cardio.calories ?? selected.caloriesEst} kcal`} />
              </div>
            )}

            {selected.exercises && selected.exercises.length > 0 && (
              <div className="mt-4 space-y-2">
                {selected.exercises.map((ex, i) => (
                  <div key={i} className="rounded-2xl border border-line bg-surface p-3.5">
                    <div className="text-[13.5px] font-semibold">{ex.name}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ex.sets.map((st) => (
                        <span key={st.setNumber} className="chip">S{st.setNumber}: {st.reps} rep{st.loadKg > 0 ? ` · ${st.loadKg} kg` : ''}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn btn-danger mt-5 w-full"
              onClick={() => {
                if (window.confirm('Excluir esta sessão do histórico? Sequência e estatísticas serão recalculadas.')) {
                  deleteSession(selected.id);
                  setSelected(null);
                  toast('Sessão excluída do histórico.');
                }
              }}
            >
              <Trash2 size={15} /> Excluir sessão
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
      <div className="text-[10.5px] uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-0.5 text-[13px] font-semibold">{value}</div>
    </div>
  );
}
