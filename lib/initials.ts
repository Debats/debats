/** Deux lettres au plus : initiales d'un nom, ou début d'une adresse e-mail. */
export function initials(displayName: string): string {
  const words = displayName.split(/[\s@._-]+/).filter(Boolean)
  const letters = words.length > 1 ? words.slice(0, 2).map((w) => w[0]) : displayName.slice(0, 2)
  return Array.from(letters).join('').toUpperCase()
}
