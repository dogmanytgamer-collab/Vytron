import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Lock, Plus, Save, Search, X } from 'lucide-react';
import type { Modality, WorkoutExercise } from '@vytrons/types';
import { EXERCISES, MODALITY_LABEL, isPremiumActive } from '@vytrons/core';
import { saveWorkout, toast, useStore } from '../store';
import { EmptyState, Field, Modal, PageHeader } from '../components/ui';

let seq = 0;
function exerciseId() {
  seq += 1;
  return `we-${Date.now().toString(36)}-${seq}`;
}

export default function WorkoutEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data } = useStore();
  const existing = id ? data?.workouts.find((w) => w.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [modality, setModality] = useState<Modality>(existing?.modality ?? 'musculacao');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [exercises, setExercises] = useState<WorkoutExercise[]>(existing?.exercises ?? []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  if (!data) return null;
  const premium = isPremiumActive(data.profile);

  if (id && !existing) {
    return (
      <div className="anim-in">
        <PageHeader title="Treino não encontrado" subtitle="Ele pode ter sido excluído." />
        <Link to="/app/treinos" className="btn btn-primary btn-sm">Voltar para treinos</Link>
      </div>
    );
  }

  const library = EXERCISES.filter((ex) => {
    if (modality === 'cardio' ? ex.modality !== 'cardio' : ex.modality !== modality) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${ex.name} ${ex.group} ${ex.equipment}`.toLowerCase().includes(q)) return false;
    return true;
  });

  function addExercise(ex: { id?: string; name: string }) {
    setExercises((prev) => [
      ...prev,
      { id: exerciseId(), name: ex.name, exerciseId: ex.id, sets: modality === 'cardio' ? 1 : 3, reps: modality === 'cardio' ? 20 : 10, loadKg: 0, restSec: modality === 'cardio' ? 0 : 60 },
    ]);
    setPickerOpen(false);
    setSearch('');
  }

  function update(id: string, patch: Partial<WorkoutExercise>) {
    setExercises((prev) => prev.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)));
  }

  function move(index: number, dir: -1 | 1) {
    setExercises((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function onSubmit() {
    setError('');
    if (name.trim().length < 2) return setError('Dê um nome ao treino.');
    if (exercises.length === 0) return setError('Adicione pelo menos um exercício.');
    if (exercises.some((ex) => ex.sets < 1 || ex.reps < 1)) return setError('Séries e repetições devem ser maiores que zero.');
    const res = saveWorkout({
      id: existing?.id,
      name: name.trim(),
      modality,
      notes: notes.trim(),
      exercises: exercises.map((ex) => ({
        ...ex,
        sets: Math.max(1, Math.round(ex.sets)),
        reps: Math.max(1, Math.round(ex.reps)),
        loadKg: Math.max(0, ex.loadKg || 0),
        restSec: Math.max(0, Math.round(ex.restSec || 0)),
      })),
      templateId: existing?.templateId,
    });
    if (res.error === 'limit') {
      setError('O plano Free permite até 5 rotinas personalizadas. Assine o Premium para criar rotinas ilimitadas.');
      return;
    }
    toast(existing ? 'Treino atualizado.' : 'Treino criado com sucesso.');
    navigate('/app/treinos');
  }

  return (
    <div className="anim-in mx-auto max-w-3xl">
      <PageHeader title={existing ? 'Editar treino' : 'Novo treino'} subtitle="Defina a modalidade, adicione exercícios e configure séries, repetições, carga e descanso." />

      <div className="space-y-5">
        <section className="card space-y-4 p-5">
          <Field label="Nome do treino">
            <input className="input" placeholder="Ex.: Peito e Tríceps — Treino A" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </Field>
          <div>
            <span className="label">Modalidade</span>
            <div className="grid grid-cols-3 gap-2">
              {(['musculacao', 'cardio', 'casa'] as Modality[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModality(m)}
                  aria-pressed={modality === m}
                  className={`rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${modality === m ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted hover:text-ink'}`}
                >
                  {MODALITY_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
          <Field label="Observações (opcional)">
            <textarea className="input min-h-[72px] resize-y" placeholder="Anotações sobre o treino, foco, cuidados..." value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={240} />
          </Field>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold">Exercícios ({exercises.length})</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setPickerOpen(true)}>
              <Plus size={15} /> Adicionar exercício
            </button>
          </div>

          {exercises.length === 0 ? (
            <EmptyState
              icon={Plus}
              title="Nenhum exercício adicionado"
              text={modality === 'cardio' ? 'Escolha a atividade de cardio e informe a duração em minutos.' : 'Busque na biblioteca ou crie um exercício personalizado.'}
              action={<button type="button" className="btn btn-dark btn-sm" onClick={() => setPickerOpen(true)}>Abrir biblioteca</button>}
            />
          ) : (
            <div className="space-y-3">
              {exercises.map((ex, i) => (
                <div key={ex.id} className="rounded-2xl border border-line bg-surface p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-lime/10 text-[11px] font-bold text-lime">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{ex.name}</span>
                    <button type="button" className="btn btn-ghost btn-icon !p-1.5" onClick={() => move(i, -1)} aria-label="Mover para cima" disabled={i === 0}><ArrowUp size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-icon !p-1.5" onClick={() => move(i, 1)} aria-label="Mover para baixo" disabled={i === exercises.length - 1}><ArrowDown size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-icon !p-1.5 text-danger" onClick={() => setExercises((prev) => prev.filter((x) => x.id !== ex.id))} aria-label="Remover exercício"><X size={15} /></button>
                  </div>
                  <div className={`mt-3 grid gap-2.5 ${modality === 'cardio' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4'}`}>
                    {modality === 'cardio' ? (
                      <label>
                        <span className="label">Duração (min)</span>
                        <input className="input" type="number" min={1} value={ex.reps} onChange={(e) => update(ex.id, { reps: Number(e.target.value) || 0, sets: 1, restSec: 0, loadKg: 0 })} />
                      </label>
                    ) : (
                      <>
                        <label>
                          <span className="label">Séries</span>
                          <input className="input" type="number" min={1} max={20} value={ex.sets} onChange={(e) => update(ex.id, { sets: Number(e.target.value) || 0 })} />
                        </label>
                        <label>
                          <span className="label">Repetições</span>
                          <input className="input" type="number" min={1} max={200} value={ex.reps} onChange={(e) => update(ex.id, { reps: Number(e.target.value) || 0 })} />
                        </label>
                        <label>
                          <span className="label">Carga (kg)</span>
                          <input className="input" type="number" min={0} step={0.5} value={ex.loadKg} onChange={(e) => update(ex.id, { loadKg: Number(e.target.value) || 0 })} />
                        </label>
                        <label>
                          <span className="label">Descanso (s)</span>
                          <input className="input" type="number" min={0} step={5} value={ex.restSec} onChange={(e) => update(ex.id, { restSec: Number(e.target.value) || 0 })} />
                        </label>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {error && <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to="/app/treinos" className="btn btn-ghost">Cancelar</Link>
          <button type="button" className="btn btn-primary" onClick={onSubmit}>
            <Save size={16} /> {existing ? 'Salvar alterações' : 'Salvar treino'}
          </button>
        </div>
      </div>

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Adicionar exercício" maxWidth="max-w-xl">
        <div className="relative mb-3">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-10" placeholder="Buscar por nome, grupo ou equipamento" value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
        </div>
        <div className="mb-3 rounded-2xl border border-line bg-surface p-3">
          <div className="text-[12px] font-semibold text-muted">Exercício personalizado</div>
          <div className="mt-2 flex gap-2">
            <input className="input" id="custom-ex" placeholder="Nome do exercício" onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const el = e.currentTarget;
                if (el.value.trim().length >= 2) addExercise({ name: el.value.trim() });
              }
            }} />
            <button
              type="button"
              className="btn btn-dark btn-sm shrink-0"
              onClick={() => {
                const el = document.getElementById('custom-ex') as HTMLInputElement | null;
                if (el && el.value.trim().length >= 2) addExercise({ name: el.value.trim() });
                else toast('Digite o nome do exercício personalizado.', 'err');
              }}
            >
              <Plus size={14} /> Adicionar
            </button>
          </div>
        </div>
        <div className="space-y-2">
          {library.length === 0 && <p className="py-4 text-center text-sm text-muted">Nenhum exercício encontrado.</p>}
          {library.map((ex) => {
            const locked = ex.premium && !premium;
            return (
              <button
                key={ex.id}
                type="button"
                disabled={locked}
                onClick={() => addExercise(ex)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${locked ? 'cursor-not-allowed border-line bg-surface/50 opacity-60' : 'border-line bg-surface hover:border-lime/40'}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold">{ex.name}</span>
                  <span className="block truncate text-[11.5px] text-muted">{ex.group} · {ex.equipment}</span>
                </span>
                {locked ? <span className="chip"><Lock size={11} /> Premium</span> : <Plus size={16} className="shrink-0 text-lime" />}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
