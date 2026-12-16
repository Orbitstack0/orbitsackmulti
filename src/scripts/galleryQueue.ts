const incompatible = new Set([0, 5]); // Auto e consórcio na lista centralizada.

export function compatible(a: number, b: number): boolean {
  return a < 0 || b < 0 || (a !== b && !(incompatible.has(a) && incompatible.has(b)));
}

export function shufflePhotos(count: number): number[] {
  const values = Array.from({ length: count }, (_, index) => index);
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function takeCompatible(queue: number[], current: number[], count: number): number | undefined {
  if (!queue.length) queue.push(...shufflePhotos(count));
  let index = queue.findIndex(value => current.every(active => compatible(value, active)));
  if (index < 0) {
    // A imagem adiada permanece no início; uma nova fila fornece alternativa
    // até que a troca do outro oval permita exibi-la.
    queue.push(...shufflePhotos(count).filter(value => !queue.includes(value)));
    index = queue.findIndex(value => current.every(active => compatible(value, active)));
  }
  return index < 0 ? undefined : queue.splice(index, 1)[0];
}
