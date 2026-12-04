const normalise = value => typeof value === 'string' ? value.trim().toLowerCase() : '';

export function updateOwnerProfile(current, update, id) {
  const next = typeof update === 'function' ? update(current) : update;
  const previousNames = new Set(current.previousNames || []);
  if (current.name && normalise(current.name) !== normalise(next.name)) previousNames.add(current.name);
  return { ...current, ...next, id: current.id ?? next.id ?? id, previousNames: [...previousNames] };
}

export function getOwnerBookings(bookings, profile) {
  const names = new Set([profile.name, ...(profile.previousNames || [])].map(normalise).filter(Boolean));
  return bookings.filter(booking => booking.ownerId != null
    ? profile.id != null && String(booking.ownerId) === String(profile.id)
    : names.has(normalise(booking.owner)));
}
