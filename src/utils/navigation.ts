export interface BackTarget {
  to: string;
  label: string;
}

/** Router state a link sets so the book and listing pages can offer a "back" link to where the user came from. */
export const backState = (to: string, label: string) => ({ backTo: { to, label } satisfies BackTarget });

export const readBackTarget = (state: unknown): BackTarget | null => {
  if (typeof state !== 'object' || state === null || !('backTo' in state)) return null;
  const { backTo } = state;
  if (typeof backTo !== 'object' || backTo === null) return null;
  const { to, label } = backTo as Record<string, unknown>;
  return typeof to === 'string' && typeof label === 'string' ? { to, label } : null;
};
