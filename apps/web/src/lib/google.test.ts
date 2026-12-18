import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearGoogleClientId, getGoogleClientId, getGoogleClientIdSource, googleConfigIssue, isGoogleConfigured, setGoogleClientId, validateGoogleClientId,
} from './google';

function mockStorage() {
  const map = new Map<string, string>();
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
  vi.stubGlobal('localStorage', storage);
  return storage;
}

describe('configuração do login com Google', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('detecta quando o Client ID não foi definido', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    expect(isGoogleConfigured()).toBe(false);
    expect(googleConfigIssue()).toMatch(/Nenhum Client ID/);
    expect(getGoogleClientIdSource()).toBe('none');
  });

  it('aceita um Client ID no formato do Google Cloud via variável de ambiente', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '1234567890-abc123.apps.googleusercontent.com');
    expect(isGoogleConfigured()).toBe(true);
    expect(googleConfigIssue()).toBeNull();
    expect(getGoogleClientIdSource()).toBe('env');
  });

  it('rejeita um valor que não parece um Client ID', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'valor-invalido');
    expect(isGoogleConfigured()).toBe(true);
    expect(googleConfigIssue()).toMatch(/não parece/);
    expect(validateGoogleClientId('valor-invalido')).toMatch(/não parece/);
  });

  it('ativa o login em tempo de execução salva o Client ID no dispositivo sem rebuild', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
    mockStorage();
    expect(googleConfigIssue()).toMatch(/Nenhum Client ID/);

    expect(setGoogleClientId('abc')).toEqual({ error: expect.stringMatching(/não parece/) });
    expect(isGoogleConfigured()).toBe(false);

    const valid = '987654321-xyz.apps.googleusercontent.com';
    expect(setGoogleClientId(`  ${valid}  `)).toEqual({});
    expect(getGoogleClientId()).toBe(valid);
    expect(getGoogleClientIdSource()).toBe('runtime');
    expect(googleConfigIssue()).toBeNull();

    clearGoogleClientId();
    expect(isGoogleConfigured()).toBe(false);
  });

  it('dá prioridade ao Client ID salvo no dispositivo sobre o do build', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '111-aaa.apps.googleusercontent.com');
    mockStorage();
    setGoogleClientId('222-bbb.apps.googleusercontent.com');
    expect(getGoogleClientId()).toBe('222-bbb.apps.googleusercontent.com');
    expect(getGoogleClientIdSource()).toBe('runtime');
  });
});
