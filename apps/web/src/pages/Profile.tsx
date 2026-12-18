import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Bell, Crown, Droplets, Dumbbell, Flame, HeartPulse, Home, LogOut, Save, Settings as SettingsIcon, TrendingUp, Building2, Sofa } from 'lucide-react';
import type { Experience, Modality, Objective, Place } from '@vytrons/types';
import {
  LEVEL_LABEL, MODALITY_LABEL, OBJECTIVE_LABEL, PLACE_LABEL, fmtFullDate, fmtMinutes, isPremiumActive, restDaysFromTraining, suggestedTrainingDays, toISO,
} from '@vytrons/core';
import { logout, toast, updateProfile, useStore } from '../store';
import { Field, PageHeader, SectionTitle } from '../components/ui';
import { Avatar } from '../components/AppShell';

const OBJ_ICONS: Record<Objective, typeof Flame> = {
  condicionamento: Activity, resistencia: HeartPulse, forca: Dumbbell, consistencia: Flame, evolucao: TrendingUp,
};
const PLACE_ICONS: Record<Place, typeof Home> = { academia: Building2, casa: Sofa, ambos: Home };
const MOD_ICONS: Record<Modality, typeof Dumbbell> = { musculacao: Dumbbell, cardio: HeartPulse, casa: Home };
const OBJECTIVE_OPTIONS = (Object.keys(OBJECTIVE_LABEL) as Objective[]).map((value) => ({ value }));
const PLACE_OPTIONS = (Object.keys(PLACE_LABEL) as Place[]).map((value) => ({ value }));
const EXPERIENCE_OPTIONS = (Object.keys(LEVEL_LABEL) as Experience[]).map((value) => ({ value }));
const MODALITY_OPTIONS = (Object.keys(MODALITY_LABEL) as Modality[]).map((value) => ({ value }));

export default function Profile() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState(data?.profile.name ?? '');
  const [objective, setObjective] = useState<Objective>(data?.profile.objective ?? 'condicionamento');
  const [place, setPlace] = useState<Place>(data?.profile.place ?? 'ambos');
  const [experience, setExperience] = useState<Experience>(data?.profile.experience ?? 'iniciante');
  const [days, setDays] = useState<number>(data?.profile.daysPerWeek ?? 3);
  const [modality, setModality] = useState<Modality>(data?.profile.preferredModality ?? 'musculacao');
  const [weightGoal, setWeightGoal] = useState(data?.profile.weightGoalKg != null ? String(data.profile.weightGoalKg) : '');
  const [error, setError] = useState('');

  if (!data) return null;
  const { profile, sessions, workouts, achievements } = data;
  const premium = isPremiumActive(profile);
  const totalSec = sessions.reduce((a, s) => a + s.durationSec, 0);

  function save(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Informe seu nome.');
    const parsedGoal = weightGoal.trim() === '' ? undefined : Number(String(weightGoal).replace(',', '.'));
    if (parsedGoal !== undefined && (!Number.isFinite(parsedGoal) || parsedGoal < 20 || parsedGoal > 400)) {
      return setError('Informe uma meta de peso entre 20 e 400 kg ou deixe em branco.');
    }
    const trainingDays = suggestedTrainingDays(days);
    updateProfile({
      name: name.trim(),
      objective,
      place,
      experience,
      daysPerWeek: days,
      preferredModality: modality,
      trainingDays,
      restDays: restDaysFromTraining(trainingDays),
      weightGoalKg: parsedGoal,
    });
    toast('Perfil atualizado.');
  }

  return (
    <div className="anim-in mx-auto max-w-4xl">
      <PageHeader title="Perfil" subtitle="Seus dados, preferências de treino e informações da conta." />

      {/* Cabeçalho do perfil */}
      <section className="card mb-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Avatar name={profile.name} size={58} />
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold">{profile.name}</h2>
            <p className="truncate text-[13px] text-muted">{profile.email}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className={`chip ${premium ? 'chip-lime' : ''}`}>{premium ? <><Crown size={11} /> Premium</> : 'Plano Free'}</span>
              <span className="chip">Desde {fmtFullDate(toISO(new Date(profile.createdAt))).split(', ').slice(1).join(', ')}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center sm:w-64">
          <div className="rounded-xl border border-line bg-surface px-2 py-2.5">
            <div className="text-base font-bold text-lime">{sessions.length}</div>
            <div className="text-[10.5px] text-muted">Sessões</div>
          </div>
          <div className="rounded-xl border border-line bg-surface px-2 py-2.5">
            <div className="text-base font-bold text-lime">{fmtMinutes(totalSec)}</div>
            <div className="text-[10.5px] text-muted">Tempo ativo</div>
          </div>
          <div className="rounded-xl border border-line bg-surface px-2 py-2.5">
            <div className="text-base font-bold text-lime">{Object.keys(achievements).length}</div>
            <div className="text-[10.5px] text-muted">Conquistas</div>
          </div>
        </div>
      </section>

      <form onSubmit={save} className="space-y-5">
        <section className="card space-y-4 p-5">
          <SectionTitle>Dados pessoais</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
            </Field>
            <Field label="E-mail" hint="O e-mail de acesso não pode ser alterado nesta versão.">
              <input className="input opacity-70" value={profile.email} readOnly aria-readonly="true" />
            </Field>
          </div>
        </section>

        <section className="card space-y-5 p-5">
          <SectionTitle>Preferências de treino</SectionTitle>

          <div>
            <span className="label">Objetivo principal</span>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {OBJECTIVE_OPTIONS.map((o) => {
                const Icon = OBJ_ICONS[o.value];
                const active = objective === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setObjective(o.value)}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left text-[13px] font-semibold transition ${
                      active ? 'border-lime bg-lime/[0.08] text-ink' : 'border-line bg-surface text-muted hover:text-ink'
                    }`}
                  >
                    <Icon size={16} className={active ? 'shrink-0 text-lime' : 'shrink-0'} /> {OBJECTIVE_LABEL[o.value]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <span className="label">Local de treino</span>
              <div className="grid gap-2">
                {PLACE_OPTIONS.map((p) => {
                  const Icon = PLACE_ICONS[p.value];
                  const active = place === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlace(p.value)}
                      className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-[13px] font-semibold transition ${
                        active ? 'border-lime bg-lime/[0.08]' : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      <Icon size={16} className={active ? 'text-lime' : ''} /> {PLACE_LABEL[p.value]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <span className="label">Nível de experiência</span>
                <div className="grid grid-cols-3 gap-2">
                  {EXPERIENCE_OPTIONS.map((e) => (
                    <button
                      key={e.value}
                      type="button"
                      aria-pressed={experience === e.value}
                      onClick={() => setExperience(e.value)}
                      className={`rounded-xl border px-2 py-2.5 text-[12.5px] font-semibold transition ${
                        experience === e.value ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {LEVEL_LABEL[e.value]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="label">Modalidade preferida</span>
                <div className="grid grid-cols-3 gap-2">
                  {MODALITY_OPTIONS.map((m) => {
                    const Icon = MOD_ICONS[m.value];
                    return (
                      <button
                        key={m.value}
                        type="button"
                        aria-pressed={modality === m.value}
                        onClick={() => setModality(m.value)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-[12px] font-semibold transition ${
                          modality === m.value ? 'border-lime bg-lime/15 text-lime' : 'border-line bg-surface text-muted hover:text-ink'
                        }`}
                      >
                        <Icon size={16} /> {MODALITY_LABEL[m.value]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <span className="label">Dias de treino por semana</span>
              <div className="grid grid-cols-7 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={days === d}
                    onClick={() => setDays(d)}
                    className={`flex aspect-square items-center justify-center rounded-xl border text-[14px] font-bold transition ${
                      days === d ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted hover:text-ink'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Seus dias de treino e descanso são redistribuídos automaticamente. Dias de descanso não quebram a sequência de disciplina.
              </p>
            </div>
            <div className="space-y-4">
              <Field label="Meta de peso corporal (kg) — opcional" hint="Usada como referência junto às suas medidas corporais.">
                <input className="input" type="number" inputMode="decimal" min={20} max={400} step={0.1} placeholder="Ex.: 75" value={weightGoal} onChange={(e) => setWeightGoal(e.target.value)} />
              </Field>
              <div className="rounded-2xl border border-line bg-surface px-3.5 py-3 text-[12px] leading-relaxed text-muted">
                <Droplets size={14} className="mr-1.5 inline text-lime" />
                Metas de hidratação e sono podem ser ajustadas na página <Link to="/app/bem-estar" className="font-semibold text-lime hover:underline">Bem-estar</Link>.
              </div>
            </div>
          </div>
        </section>

        {error && <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger" role="alert">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <Link to="/app/configuracoes" className="btn btn-ghost"><SettingsIcon size={16} /> Configurações</Link>
            <Link to="/app/premium" className="btn btn-ghost"><Crown size={16} className="text-lime" /> {premium ? 'Gerenciar Premium' : 'Conhecer o Premium'}</Link>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              <LogOut size={16} /> Sair
            </button>
            <button type="submit" className="btn btn-primary"><Save size={16} /> Salvar perfil</button>
          </div>
        </div>
      </form>

      <p className="mt-6 text-center text-[11.5px] text-muted">
        Você tem {workouts.length} {workouts.length === 1 ? 'rotina salva' : 'rotinas salvas'} e {sessions.length} {sessions.length === 1 ? 'sessão registrada' : 'sessões registradas'}.
        {' '}<Link to="/app/ajuda" className="text-lime hover:underline">Precisa de ajuda?</Link>
      </p>
      <span className="hidden"><Bell size={1} /></span>
    </div>
  );
}
