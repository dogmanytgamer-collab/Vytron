import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, ArrowRight, Check, Dumbbell, Flame, HeartPulse, Home, Target, TrendingUp, Building2, Sofa } from 'lucide-react';
import type { Experience, Modality, Objective, Place } from '@vytrons/types';
import { Logo, ProgressBar } from '../components/ui';
import { completeOnboarding, useStore } from '../store';

const OBJECTIVES: { value: Objective; label: string; desc: string; icon: typeof Flame }[] = [
  { value: 'condicionamento', label: 'Condicionamento físico', desc: 'Melhorar fôlego, disposição e capacidade geral.', icon: Activity },
  { value: 'resistencia', label: 'Resistência', desc: 'Aguentar mais tempo e recuperar mais rápido.', icon: HeartPulse },
  { value: 'forca', label: 'Força', desc: 'Aumentar cargas e evoluir nos movimentos.', icon: Dumbbell },
  { value: 'consistencia', label: 'Consistência', desc: 'Criar o hábito de treinar com regularidade.', icon: Flame },
  { value: 'evolucao', label: 'Evolução física', desc: 'Acompanhar peso, medidas e desempenho.', icon: TrendingUp },
];

const PLACES: { value: Place; label: string; desc: string; icon: typeof Home }[] = [
  { value: 'academia', label: 'Academia', desc: 'Treinos com máquinas, barras e halteres.', icon: Building2 },
  { value: 'casa', label: 'Em casa', desc: 'Rotinas com peso do corpo e pouco espaço.', icon: Sofa },
  { value: 'ambos', label: 'Academia e em casa', desc: 'Alterno entre os dois ambientes.', icon: Home },
];

const LEVELS: { value: Experience; label: string; desc: string }[] = [
  { value: 'iniciante', label: 'Iniciante', desc: 'Estou começando agora ou voltando a treinar.' },
  { value: 'intermediario', label: 'Intermediário', desc: 'Treino com alguma regularidade.' },
  { value: 'avancado', label: 'Avançado', desc: 'Treino há bastante tempo e conheço os exercícios.' },
];

const MODALITIES: { value: Modality; label: string; desc: string; icon: typeof Flame }[] = [
  { value: 'musculacao', label: 'Musculação', desc: 'Força e hipertrofia com pesos e máquinas.', icon: Dumbbell },
  { value: 'cardio', label: 'Cardio', desc: 'Corrida, caminhada, ciclismo e mais.', icon: HeartPulse },
  { value: 'casa', label: 'Exercícios em casa', desc: 'Treino com o peso do corpo, sem equipamentos.', icon: Home },
];

export default function Onboarding() {
  const { profile } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [objective, setObjective] = useState<Objective | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [modality, setModality] = useState<Modality | null>(null);

  if (!profile) return null;
  const total = 5;

  const canAdvance = [Boolean(objective), Boolean(place), Boolean(experience), Boolean(days), Boolean(modality)][step];

  function finish() {
    if (!objective || !place || !experience || !days || !modality) return;
    completeOnboarding({ objective, place, experience, daysPerWeek: days, preferredModality: modality });
    navigate('/app', { replace: true });
  }

  return (
    <div className="bg-radial-lime min-h-dvh bg-bg">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between">
          <Logo size={30} />
          <span className="text-xs text-muted">Passo {step + 1} de {total}</span>
        </div>
        <div className="mt-5">
          <ProgressBar value={((step + 1) / total) * 100} />
        </div>

        <div className="anim-in mt-8 flex-1" key={step}>
          {step === 0 && (
            <Step title={`Olá, ${profile.name.split(' ')[0]}! Qual é seu principal objetivo?`} subtitle="Usamos isso para ajustar recomendações e metas.">
              <OptionList options={OBJECTIVES} value={objective} onChange={setObjective} cols />
            </Step>
          )}
          {step === 1 && (
            <Step title="Onde você costuma treinar?" subtitle="Os modelos sugeridos respeitam o seu ambiente.">
              <OptionList options={PLACES} value={place} onChange={setPlace} />
            </Step>
          )}
          {step === 2 && (
            <Step title="Qual é seu nível de experiência?" subtitle="Você poderá alterar isso depois no perfil.">
              <OptionList options={LEVELS} value={experience} onChange={setExperience} />
            </Step>
          )}
          {step === 3 && (
            <Step title="Quantos dias pretende treinar por semana?" subtitle="Os dias de descanso fazem parte do plano e não quebram sua sequência.">
              <div className="grid grid-cols-7 gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`flex aspect-square items-center justify-center rounded-2xl border text-lg font-bold transition ${
                      days === d ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-ink hover:border-lime/40'
                    }`}
                    aria-pressed={days === d}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-center text-[13px] text-muted">{days ? `${days} ${days === 1 ? 'dia' : 'dias'} de treino por semana` : 'Escolha de 1 a 7 dias'}</p>
            </Step>
          )}
          {step === 4 && (
            <Step title="Qual é sua modalidade preferida?" subtitle="Você poderá usar todas as modalidades, mas essa será priorizada no treino do dia.">
              <OptionList options={MODALITIES} value={modality} onChange={setModality} />
            </Step>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 pb-4">
          <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ArrowLeft size={16} /> Voltar
          </button>
          {step < total - 1 ? (
            <button type="button" className="btn btn-primary px-7" disabled={!canAdvance} onClick={() => setStep((s) => s + 1)}>
              Continuar <ArrowRight size={16} />
            </button>
          ) : (
            <button type="button" className="btn btn-primary px-7" disabled={!canAdvance} onClick={finish}>
              Concluir <Check size={17} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Step({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-[24px] font-bold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
      <p className="mt-2 text-sm text-muted">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

interface Option<T extends string> {
  value: T;
  label: string;
  desc: string;
  icon?: typeof Flame;
}

function OptionList<T extends string>({ options, value, onChange, cols = false }: { options: Option<T>[]; value: T | null; onChange: (v: T) => void; cols?: boolean }) {
  return (
    <div className={`grid gap-3 ${cols ? 'sm:grid-cols-2' : ''}`}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              active ? 'border-lime bg-lime/[0.08]' : 'border-line bg-card hover:border-[#36423a]'
            }`}
          >
            {o.icon && (
              <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-lime text-[#0b1006]' : 'bg-lime/10 text-lime'}`}>
                <o.icon size={19} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold">{o.label}</span>
              <span className="block text-[12.5px] text-muted">{o.desc}</span>
            </span>
            <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${active ? 'border-lime bg-lime text-[#0b1006]' : 'border-line'}`}>
              {active && <Check size={12} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
      {!options.some((o) => o.icon) && <span className="hidden"><Target size={1} /></span>}
    </div>
  );
}
