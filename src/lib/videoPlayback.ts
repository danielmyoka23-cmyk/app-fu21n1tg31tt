const positions = new Map<string, number>();

export function rememberPosition(id: string, time: number): void {
  if (!id || !Number.isFinite(time) || time <= 0) return;
  positions.set(id, time);
}

export function recallPosition(id: string): number {
  return positions.get(id) ?? 0;
}

export function clearPosition(id: string): void {
  positions.delete(id);
}
