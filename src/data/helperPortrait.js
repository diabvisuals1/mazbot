import { registeredHelperId } from './helperDashboard.js';

// Stock portrait for the fictional Seif profile, by Mohammed Hassan (Pexels, photo 29727776).
export const sampleSeifPhoto = '/assets/helper-portraits/seif-sample.jpg';
export const formerSeifAvatar = '/assets/helper-home/final/avatar.svg';
export const isSameHelperName = (a, b) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

export function photoSource(source) {
  return typeof source === 'string' &&
    (/^data:image\/(?:jpeg|png|webp);base64,/i.test(source) || /\.(?:jpe?g|png|webp|avif)(?:[?#]|$)/i.test(source))
    ? source : '';
}

export function profilePortrait(profile) {
  return photoSource(profile?.avatar) || photoSource(profile?.image) ||
    (profile?.sample && isSameHelperName(profile.name, 'Seif Adel') &&
      [profile.avatar, profile.image].includes(formerSeifAvatar) ? sampleSeifPhoto : '');
}

export function bookingHelperPortrait(booking, workflow = {}, directory = []) {
  if (!booking) return '';
  const { helper } = workflow;
  const primary = helper?.name ? [{ ...helper, id: helper.id || registeredHelperId }] : [];
  const providers = [...(workflow.team || []), ...primary, ...directory];
  const record = booking.helperId
    ? providers.find(provider => provider.id === booking.helperId)
    : providers.find(provider => isSameHelperName(provider.name, booking.helper));
  const match = record?.canonicalId ? providers.find(provider => provider.id === record.canonicalId) || record : record;
  const currentPhoto = profilePortrait(match);
  if (currentPhoto || match?.image === '' || match?.avatar === '') return currentPhoto;
  const samplePhoto = booking.sample && booking.helperId === registeredHelperId &&
    booking.helperImage === formerSeifAvatar && isSameHelperName(booking.helper, 'Seif Adel') ? sampleSeifPhoto : '';
  const snapshot = photoSource(booking.helperImage);
  if (!snapshot) return samplePhoto;
  const familiarProfiles = directory.filter(provider => profilePortrait(provider) === snapshot);
  return familiarProfiles.length && !familiarProfiles.some(provider => isSameHelperName(provider.name, booking.helper)) ? '' : snapshot;
}
