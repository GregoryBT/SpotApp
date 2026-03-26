export function msToHoursMinutes(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function formatMsToCompact(ms) {
  const hours = Math.floor(ms / 3600000);
  if (hours > 0) return `${hours}h`;
  const minutes = Math.floor(ms / 60000);
  return `${minutes}m`;
}
