// Limiteur de tentatives en mémoire (protection contre le brute-force).
// Suffisant pour un site à instance unique.

type Entry = { count: number; firstAt: number; blockedUntil: number };

const attempts = new Map<string, Entry>();

const WINDOW_MS = 15 * 60 * 1000; // fenêtre de 15 min
const MAX_ATTEMPTS = 5; // 5 essais autorisés
const BLOCK_MS = 15 * 60 * 1000; // blocage de 15 min

export type RateResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

export function checkRateLimit(key: string): RateResult {
  const now = Date.now();
  const e = attempts.get(key);

  if (e && e.blockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil((e.blockedUntil - now) / 1000),
    };
  }

  if (!e || now - e.firstAt > WINDOW_MS) {
    return { allowed: true, remaining: MAX_ATTEMPTS - 1, retryAfterSec: 0 };
  }

  const remaining = MAX_ATTEMPTS - e.count;
  return { allowed: remaining > 0, remaining: Math.max(0, remaining - 1), retryAfterSec: 0 };
}

// Enregistre un échec ; renvoie true si l'IP est désormais bloquée
export function registerFailure(key: string): void {
  const now = Date.now();
  const e = attempts.get(key);
  if (!e || now - e.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: now, blockedUntil: 0 });
    return;
  }
  e.count += 1;
  if (e.count >= MAX_ATTEMPTS) {
    e.blockedUntil = now + BLOCK_MS;
  }
  attempts.set(key, e);
}

// Réinitialise après une connexion réussie
export function resetRateLimit(key: string): void {
  attempts.delete(key);
}

// Nettoyage périodique léger
export function cleanup() {
  const now = Date.now();
  for (const [k, e] of attempts) {
    if (e.blockedUntil < now && now - e.firstAt > WINDOW_MS) {
      attempts.delete(k);
    }
  }
}
