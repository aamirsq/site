/**
 * Pure helpers for toggling and persisting the visitor's Runway Review List
 * (favorite public repositories bookmarked locally in the browser).
 */
export function toggleSavedId(currentIds: number[], targetId: number): number[] {
  if (currentIds.includes(targetId)) {
    return currentIds.filter((id) => id !== targetId);
  }
  return [...currentIds, targetId];
}

export function stepRunwayIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return ((current + delta) % total + total) % total;
}
