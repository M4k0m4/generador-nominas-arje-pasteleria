type GuardReason = 'busy' | 'cooldown';

type GuardResult = {
  ok: boolean;
  reason?: GuardReason;
  finish: () => void;
};

const activeActions = new Set<string>();
const lastRunAt = new Map<string, number>();

export const getGuardMessage = (reason?: GuardReason) => {
  if (reason === 'busy') return 'Esta operación ya está en proceso. Espera a que termine.';
  if (reason === 'cooldown') return 'Espera unos segundos antes de repetir esta operación.';
  return 'No se pudo iniciar la operación.';
};

export const startGuardedAction = (
  action: string,
  options: { cooldownMs?: number; exclusive?: boolean } = {}
): GuardResult => {
  const cooldownMs = options.cooldownMs ?? 1500;
  const exclusive = options.exclusive ?? true;
  const now = Date.now();
  const lastRun = lastRunAt.get(action) || 0;

  if (exclusive && activeActions.has(action)) {
    return { ok: false, reason: 'busy', finish: () => undefined };
  }

  if (now - lastRun < cooldownMs) {
    return { ok: false, reason: 'cooldown', finish: () => undefined };
  }

  activeActions.add(action);
  lastRunAt.set(action, now);

  return {
    ok: true,
    finish: () => {
      activeActions.delete(action);
    },
  };
};
