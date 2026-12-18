import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, BellRing, Download, FileText, KeyRound, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import type { NotificationSettings } from '@vytrons/types';
import { changePassword, deleteAccount, exportData, requestNotificationPermission, toast, updateProfile, useStore } from '../store';
import { Field, Modal, PageHeader, SectionTitle, Spinner } from '../components/ui';

const HOURS = Array.from({ length: 24 }, (_, h) => h);

export default function Settings() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [permission, setPermission] = useState<string>(() => (typeof Notification !== 'undefined' ? Notification.permission : 'indisponível'));
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwOk, setPwOk] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  if (!data) return null;
  const { profile } = data;
  const settings = profile.notifications;
  const googleAccount = profile.authProvider === 'google';

  function patch(p: Partial<NotificationSettings>) {
    updateProfile({ notifications: { ...settings, ...p } });
  }

  async function toggleEnabled(next: boolean) {
    if (!next) {
      patch({ enabled: false });
      return;
    }
    if (typeof Notification === 'undefined') {
      toast('Este dispositivo/navegador não oferece notificações do sistema. Seus lembretes continuam visíveis na central de notificações do app.', 'err');
      patch({ enabled: true });
      return;
    }
    if (Notification.permission !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermission(typeof Notification !== 'undefined' ? Notification.permission : 'indisponível');
      if (!granted) {
        toast('Permissão de notificações não concedida pelo sistema/navegador. Ative nas configurações do dispositivo para receber alertas.', 'err');
        patch({ enabled: true });
        return;
      }
    }
    patch({ enabled: true });
    toast('Lembretes ativados.');
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setPwError('');
    setPwOk('');
    if (!googleAccount && !pw.current) return setPwError('Informe sua senha atual.');
    if (pw.next.length < 6) return setPwError('A nova senha deve ter ao menos 6 caracteres.');
    if (pw.next !== pw.confirm) return setPwError('A confirmação não coincide com a nova senha.');
    setPwLoading(true);
    const res = await changePassword(pw.current, pw.next);
    setPwLoading(false);
    if (res.error) return setPwError(res.error);
    setPw({ current: '', next: '', confirm: '' });
    setPwOk(googleAccount ? 'Senha local definida. Você também pode continuar entrando com o Google.' : 'Senha alterada com sucesso.');
    toast(googleAccount ? 'Senha local definida.' : 'Senha alterada.');
  }

  function downloadExport() {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vytrons-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Arquivo com seus dados gerado.');
  }

  async function confirmDelete() {
    setDeleteError('');
    if (!googleAccount && !deletePassword) return setDeleteError('Informe sua senha para confirmar.');
    setDeleteLoading(true);
    const res = await deleteAccount(deletePassword);
    setDeleteLoading(false);
    if (res.error) return setDeleteError(res.error);
    toast('Conta e dados excluídos.');
    navigate('/', { replace: true });
  }

  return (
    <div className="anim-in mx-auto max-w-3xl">
      <PageHeader title="Configurações" subtitle="Notificações, segurança, seus dados e conta." />

      {/* Notificações */}
      <section className="card mb-5 p-5">
        <SectionTitle action={settings.enabled ? <span className="chip chip-soft"><BellRing size={12} /> Ativos</span> : <span className="chip">Desativados</span>}>
          Notificações e lembretes
        </SectionTitle>

        <div className="mb-4 rounded-2xl border border-line bg-surface p-4 text-[12.5px] leading-relaxed text-muted">
          <div className="flex items-start gap-2.5">
            <Bell size={16} className="mt-0.5 shrink-0 text-lime" />
            <span>
              Os alertas do sistema dependem de permissão do dispositivo/navegador.{' '}
              {permission === 'granted'
                ? 'Permissão concedida neste dispositivo.'
                : permission === 'denied'
                  ? 'Permissão negada — para receber alertas, libere as notificações nas configurações do navegador ou do sistema.'
                  : permission === 'indisponível'
                    ? 'Este ambiente não expõe notificações do sistema; os avisos continuam registrados no sino do app.'
                    : 'A permissão será solicitada ao ativar os lembretes.'}
            </span>
          </div>
        </div>

        <ul className="divide-y divide-line">
          <ToggleRow
            label="Ativar lembretes"
            desc="Lembrete de treino nos dias programados e avisos de metas e conquistas."
            checked={settings.enabled}
            onChange={toggleEnabled}
          />
          <ToggleRow
            label="Lembrete de treino"
            desc={`Aviso no horário escolhido, apenas em dias de treino em que você ainda não registrou atividade (a partir das ${String(settings.hour).padStart(2, '0')}:00).`}
            checked={settings.workout}
            disabled={!settings.enabled}
            onChange={(v) => patch({ workout: v })}
          />
          <ToggleRow
            label="Relatório semanal"
            desc="Avisos de resumo e fechamento da semana."
            checked={settings.weeklyReport}
            disabled={!settings.enabled}
            onChange={(v) => patch({ weeklyReport: v })}
          />
          <ToggleRow
            label="Conquistas e metas"
            desc="Notificação quando uma conquista for desbloqueada ou uma meta for atingida."
            checked={settings.achievements}
            disabled={!settings.enabled}
            onChange={(v) => patch({ achievements: v })}
          />
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <div>
            <div className="text-[13px] font-semibold">Horário do lembrete de treino</div>
            <div className="text-[11.5px] text-muted">Usado apenas quando o lembrete de treino está ativo.</div>
          </div>
          <select
            className="input !w-auto min-w-[110px]"
            value={settings.hour}
            disabled={!settings.enabled}
            onChange={(e) => {
              patch({ hour: Number(e.target.value) });
              toast('Horário atualizado.');
            }}
            aria-label="Horário do lembrete de treino"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
            ))}
          </select>
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
          Enquanto o app estiver fechado, notificações locais do navegador não são disparadas. Em produção, o envio remoto (push) será feito pelo backend configurado.
        </p>
      </section>

      {/* Segurança */}
      <section className="card mb-5 p-5">
        <SectionTitle>Segurança da conta</SectionTitle>
        <form onSubmit={submitPassword} className="space-y-4" noValidate>
          {googleAccount ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-lime/25 bg-lime/[0.06] px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime" />
              <span>
                Sua conta entra com o <strong className="text-ink">Google</strong>. Você pode definir uma senha local opcional para entrar também por e-mail e senha neste dispositivo.
              </span>
            </div>
          ) : (
            <Field label="Senha atual">
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input pl-10" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              </div>
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={googleAccount ? 'Nova senha local' : 'Nova senha'} hint="Mínimo de 6 caracteres.">
              <div className="relative">
                <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input pl-10" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              </div>
            </Field>
            <Field label="Confirmar nova senha">
              <div className="relative">
                <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input pl-10" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </div>
            </Field>
          </div>
          {pwError && <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger" role="alert">{pwError}</p>}
          {pwOk && <p className="rounded-xl border border-lime/30 bg-lime/10 px-3.5 py-2.5 text-[13px] text-lime">{pwOk}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={pwLoading}>
            {pwLoading ? <Spinner /> : <KeyRound size={15} />} {googleAccount ? 'Definir senha local' : 'Alterar senha'}
          </button>
          <p className="text-[11.5px] leading-relaxed text-muted">
            No modo local, sua senha é guardada apenas como hash com sal no armazenamento do dispositivo. Em produção com Supabase, a autenticação é feita pelo servidor.
          </p>
        </form>
      </section>

      {/* Dados */}
      <section className="card mb-5 p-5">
        <SectionTitle>Seus dados</SectionTitle>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[13.5px] font-semibold">Exportar meus dados</div>
            <p className="mt-0.5 max-w-md text-[12.5px] leading-relaxed text-muted">
              Gera um arquivo JSON com seu perfil, treinos, sessões, metas, desafios, conquistas, bem-estar e transações registradas.
            </p>
          </div>
          <button type="button" className="btn btn-dark btn-sm shrink-0" onClick={downloadExport}>
            <Download size={15} /> Exportar JSON
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <Link to="/termos" className="btn btn-ghost btn-sm"><FileText size={14} /> Termos de uso</Link>
          <Link to="/privacidade" className="btn btn-ghost btn-sm"><ShieldCheck size={14} /> Privacidade</Link>
          <Link to="/cookies" className="btn btn-ghost btn-sm"><FileText size={14} /> Cookies</Link>
        </div>
      </section>

      {/* Zona de perigo */}
      <section className="card border-danger/30 p-5">
        <SectionTitle action={<AlertTriangle size={17} className="text-danger" />}>Zona de perigo</SectionTitle>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[13.5px] font-semibold">Excluir minha conta</div>
            <p className="mt-0.5 max-w-md text-[12.5px] leading-relaxed text-muted">
              Remove permanentemente sua conta e todos os dados associados neste armazenamento. Esta ação não pode ser desfeita.
            </p>
          </div>
          <button type="button" className="btn btn-danger btn-sm shrink-0" onClick={() => { setDeletePassword(''); setDeleteError(''); setDeleteOpen(true); }}>
            <Trash2 size={15} /> Excluir conta
          </button>
        </div>
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Excluir conta permanentemente"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleteOpen(false)}>Cancelar</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={confirmDelete} disabled={deleteLoading}>
              {deleteLoading ? <Spinner /> : <Trash2 size={15} />} Excluir definitivamente
            </button>
          </div>
        }
      >
        <div className="rounded-2xl border border-danger/35 bg-danger/[0.08] p-4 text-[12.5px] leading-relaxed text-muted">
          <strong className="text-danger">Atenção:</strong> serão apagados seu perfil, treinos personalizados, histórico de sessões, metas, desafios, conquistas, registros de bem-estar e transações locais. Não é possível recuperar esses dados depois.
        </div>
        <div className="mt-4">
          {googleAccount ? (
            <p className="rounded-xl border border-line bg-surface px-3.5 py-3 text-[12.5px] leading-relaxed text-muted">
              Sua conta está conectada ao Google. A exclusão será confirmada pela sessão atual e remove os dados apenas deste dispositivo.
            </p>
          ) : (
            <Field label="Confirme sua senha para continuar">
              <input className="input" type="password" autoComplete="current-password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
            </Field>
          )}
        </div>
        {deleteError && <p className="mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger" role="alert">{deleteError}</p>}
      </Modal>
    </div>
  );
}

function ToggleRow({ label, desc, checked, onChange, disabled = false }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <li className={`flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0 ${disabled ? 'opacity-50' : ''}`}>
      <div className="min-w-0">
        <div className="text-[13.5px] font-semibold">{label}</div>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full border transition disabled:cursor-not-allowed ${checked ? 'border-lime bg-lime' : 'border-line bg-[#202722]'}`}
      >
        <span className={`absolute top-0.5 size-[22px] rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </li>
  );
}
