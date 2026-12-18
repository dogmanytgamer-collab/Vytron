import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Flame, HeartPulse } from 'lucide-react';
import { CARDIO_MET_OPTIONS, calcPace, estimateCardioCalories, fmtDuration } from '@vytrons/core';
import { logSession, toast, useStore } from '../store';
import { Field, PageHeader } from '../components/ui';

export default function CardioPage() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(CARDIO_MET_OPTIONS[0]);
  const [minutes, setMinutes] = useState('30');
  const [seconds, setSeconds] = useState('0');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [error, setError] = useState('');
  if (!data) return null;

  const durationSec = (Number(minutes) || 0) * 60 + (Number(seconds) || 0);
  const distKm = Number(distance.replace(',', '.')) || 0;
  const estimated = estimateCardioCalories(activity, Math.max(1, durationSec));

  function submit() {
    setError('');
    if (durationSec < 10) return setError('Informe uma duração de pelo menos 10 segundos.');
    if (durationSec > 24 * 3600) return setError('Duração máxima de 24 horas.');
    if (distKm < 0) return setError('Distância inválida.');
    const startedAt = new Date(Date.now() - durationSec * 1000).toISOString();
    logSession({
      name: activity,
      modality: 'cardio',
      startedAt,
      durationSec,
      cardio: {
        activity,
        durationSec,
        distanceKm: distKm > 0 ? distKm : undefined,
        calories: Number(calories) > 0 ? Number(calories) : undefined,
        speedKmh: distKm > 0 ? Math.round((distKm / (durationSec / 3600)) * 10) / 10 : undefined,
        pace: distKm > 0 ? calcPace(distKm, durationSec) : undefined,
      },
    });
    toast('Atividade de cardio registrada.');
    navigate('/app/historico');
  }

  return (
    <div className="anim-in mx-auto max-w-2xl">
      <PageHeader title="Registrar cardio" subtitle="Corrida, caminhada, ciclismo, esteira, bicicleta, elíptico ou corda." />

      <section className="card space-y-4 p-5">
        <Field label="Atividade">
          <select className="input" value={activity} onChange={(e) => setActivity(e.target.value)}>
            {CARDIO_MET_OPTIONS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </Field>

        <div>
          <span className="label">Duração</span>
          <div className="grid grid-cols-2 gap-3">
            <label className="relative">
              <input className="input pr-12" type="number" inputMode="numeric" min={0} max={1440} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">min</span>
            </label>
            <label className="relative">
              <input className="input pr-12" type="number" inputMode="numeric" min={0} max={59} value={seconds} onChange={(e) => setSeconds(e.target.value)} />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">seg</span>
            </label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Distância (km) — opcional">
            <input className="input" type="number" inputMode="decimal" min={0} step={0.01} placeholder="Ex.: 5,0" value={distance} onChange={(e) => setDistance(e.target.value)} />
          </Field>
          <Field label="Calorias — opcional" hint={`Estimativa automática: ${estimated} kcal`}>
            <input className="input" type="number" inputMode="numeric" min={0} placeholder={`~${estimated}`} value={calories} onChange={(e) => setCalories(e.target.value)} />
          </Field>
        </div>

        <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-3.5 text-[12px] text-muted">
          <span className="chip"><HeartPulse size={12} /> {durationSec > 0 ? fmtDuration(durationSec) : '—'}</span>
          <span className="chip"><Flame size={12} /> {estimated} kcal estimadas</span>
          {distKm > 0 && durationSec > 0 && <span className="chip">{calcPace(distKm, durationSec)}</span>}
          {distKm > 0 && durationSec > 0 && <span className="chip">{((distKm / durationSec) * 3600).toFixed(1).replace('.', ',')} km/h</span>}
        </div>

        {error && <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger" role="alert">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link to="/app/treinos" className="btn btn-ghost">Cancelar</Link>
          <button type="button" className="btn btn-primary" onClick={submit}>
            <Check size={17} /> Salvar atividade
          </button>
        </div>
      </section>
    </div>
  );
}
