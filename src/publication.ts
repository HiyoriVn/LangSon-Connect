// Images held from public distribution pending confirmation of usage rights.
export function isHeldImage(path: string | null | undefined): boolean {
  return typeof path === 'string' &&
    /^(?:\/assets\/lessons\/(?:claude-|notebooklm-)[^/]+|\/assets\/livelihood\/[^/]+)\.jpg(?:[?#].*)?$/i.test(path);
}

export function publicLessonStep(step: unknown): unknown {
  if (!step || typeof step !== 'object' || Array.isArray(step)) return step;
  const copy = { ...(step as Record<string, unknown>) };
  if (typeof copy.image === 'string' && isHeldImage(copy.image)) delete copy.image;
  if (Array.isArray(copy.images)) {
    copy.images = copy.images.filter(image => typeof image !== 'string' || !isHeldImage(image));
  }
  return copy;
}
