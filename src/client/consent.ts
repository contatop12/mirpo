/**
 * Aviso de cookies — padrão da agência: a medição (GTM) roda desde a primeira visita e o
 * visitante pode recusar. A recusa fica no localStorage e impede o carregamento das tags.
 */
const KEY = 'mirpo-cookie-consent';
const GTM_SRC = 'googletagmanager.com/gtm.js';
const TRACKING_COOKIE = /^(_ga|_gid|_gat|_gcl|_gac|_fbp$|_fbc$)/;

type Choice = 'accepted' | 'denied';

const readChoice = (): Choice | null => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
};

/** Grava a escolha; devolve false se o navegador bloqueou o armazenamento. */
const saveChoice = (choice: Choice): boolean => {
  try {
    localStorage.setItem(KEY, choice);
    return localStorage.getItem(KEY) === choice;
  } catch {
    return false;
  }
};

/** Usado pelo carregador do GTM: com recusa guardada, a tag nem é injetada. */
export const isDenied = (): boolean => readChoice() === 'denied';

/** Apaga os cookies de medição no host e em cada domínio pai. */
const clearTrackingCookies = (): void => {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim() ?? '')
    .filter((n) => TRACKING_COOKIE.test(n));
  const parts = location.hostname.split('.');
  const domains: (string | null)[] = [null];
  for (let i = 0; i < parts.length - 1; i++) {
    const d = parts.slice(i).join('.');
    domains.push(d, `.${d}`);
  }
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
};

const tagLoaded = (): boolean => !!document.querySelector(`script[src*="${GTM_SRC}"]`);

export const initConsent = (): void => {
  const box = document.querySelector<HTMLElement>('[data-consent]');
  if (!box) return;
  if (readChoice()) return;

  const hide = (): void => {
    box.classList.remove('is-in');
    box.hidden = true;
  };

  box.querySelector('[data-consent-accept]')?.addEventListener('click', () => {
    saveChoice('accepted');
    hide();
  });

  box.querySelector('[data-consent-deny]')?.addEventListener('click', () => {
    const saved = saveChoice('denied');
    clearTrackingCookies();
    hide();
    // Um contêiner GTM já carregado só deixa de rodar com recarga; sem armazenamento a recarga traria a tag de volta.
    if (saved && tagLoaded()) location.reload();
  });

  box.hidden = false;
  requestAnimationFrame(() => box.classList.add('is-in'));
};
