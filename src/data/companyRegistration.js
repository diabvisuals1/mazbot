export const companyRegistrationSteps = [
  ['personal', 'Personal Information', 'Enter the helper’s basic information.'],
  ['professional', 'Professional Information', 'Tell us about the helper’s experience.'],
  ['work', 'Work Details', 'Choose the work arrangements and preferences.'],
  ['availability', 'Availability', 'Set the helper’s working schedule.'],
  ['pricing', 'Pricing & Location', 'Set service rates and where the helper works.'],
  ['documents', 'Documents & Verification', 'Save the helper’s supporting documents.'],
];

export const companyDocumentSlots = [
  ['idFront', 'National ID · Front', true], ['idBack', 'National ID · Back', true],
  ['record', 'Criminal Record'], ['medical', 'Medical Certificate'],
  ['certificate', 'Professional Certificates'], ['extra', 'Additional Documents'],
];

export function newHelperDraft(id, member = {}) {
  return {
    ...member, id, name: member.name || '', location: member.location || '', languages: member.languages || [],
    services: member.services || [], skills: Array.isArray(member.skills) ? member.skills : [], serviceTypes: member.serviceTypes || [],
    preferences: member.preferences || [], days: member.days || [], availableDates: member.availableDates || [],
    workWindow: member.workWindow || { start: '09:00', end: '17:00' }, availabilityType: member.availabilityType || 'weekly',
    serviceRates: member.serviceRates || Object.fromEntries((member.services || []).map(service => [service, { amount: member.price ?? '', unit: 'day' }])),
    serviceAreas: member.serviceAreas || [], companyDocuments: member.companyDocuments || {},
  };
}

export function registrationError(step, draft, today, { requireDocuments = true } = {}) {
  if (step === 'personal') {
    if (draft.name.trim().length < 2) return 'Enter the helper’s full name.';
    if (draft.dateOfBirth && (draft.dateOfBirth >= today || Number.isNaN(+new Date(draft.dateOfBirth)))) return 'Enter a valid date of birth.';
    if (draft.phone && !/^\+?\d{10,15}$/.test(draft.phone.replace(/[\s()-]/g, ''))) return 'Enter a valid phone number.';
    if (!draft.location.trim()) return 'Enter the helper’s area.';
  }
  if (step === 'professional' && (!draft.services.length || draft.experience == null || draft.experience === '' ||
      !Number.isInteger(Number(draft.experience)) || Number(draft.experience) < 0 || Number(draft.experience) > 60)) return 'Choose a service and enter between 0 and 60 years of experience.';
  if (step === 'work' && (!draft.employmentType || !draft.livingArrangement || !draft.serviceTypes.length)) return 'Choose an employment type, a living arrangement and at least one service type.';
  if (step === 'availability') {
    if (!draft.workWindow.start || !draft.workWindow.end || draft.workWindow.start >= draft.workWindow.end) return 'Enter a working window that ends after it starts.';
    if (draft.availabilityType === 'dates' ? !draft.availableDates.some(date => date >= today) : !draft.days.length) return 'Choose at least one working day or an upcoming date.';
  }
  if (step === 'pricing') {
    if (!draft.services.length || draft.services.some(service => {
      const rate = draft.serviceRates[service];
      return !['hour','day'].includes(rate?.unit) || !Number.isFinite(Number(rate.amount)) || Number(rate.amount) <= 0;
    })) return 'Enter a positive hourly or daily rate for each service.';
    if (!draft.serviceAreas.length) return 'Choose at least one service area.';
  }
  if (step === 'documents' && requireDocuments && !hasIdentityDocuments(draft)) return 'Add both sides of the helper’s ID to submit the profile.';
  return '';
}

export const hasIdentityDocuments = draft => Boolean(draft.companyDocuments?.idFront && draft.companyDocuments?.idBack);

export function saveCompanyMember(draft, current, company, today) {
  const editedDocuments = current && JSON.stringify(current.companyDocuments || {}) !== JSON.stringify(draft.companyDocuments);
  const name = draft.name.trim();
  const previousNames = current?.name && current.name !== name
    ? [...new Set([...(current.previousNames || []), current.name])]
    : current?.previousNames;
  const businessRecord = {
    ...current, ...draft, companyId: company, name, previousNames, location: draft.location.trim(),
    experience: Number(draft.experience), price: Number(draft.serviceRates[draft.services[0]].amount),
    serviceRates: Object.fromEntries(draft.services.map(service => [service, {
      unit: draft.serviceRates[service].unit, amount: Number(draft.serviceRates[service].amount),
    }])),
    active: current ? current.active !== false : true, createdAt: current?.createdAt || today,
  };
  if (!current || editedDocuments) {
    businessRecord.verification = hasIdentityDocuments(draft) ? 'Pending review' : 'Not submitted';
    businessRecord.published = false;
    businessRecord.verificationUpdatedAt = today;
  } else if (!current.companyId) {
    businessRecord.published = Boolean(current.published ?? ['Verified','Reviewed in preview'].includes(current.verification));
  }
  return businessRecord;
}
