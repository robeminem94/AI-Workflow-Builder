/** Shows hours with one decimal, or minutes when the value would round to almost nothing. */
export function formatHours(hours: number, unit = "h") {
  if (hours < 0.1) {
    return `${Math.round(hours * 60)} min`;
  }

  return `${Math.round(hours * 10) / 10}${unit}`;
}
