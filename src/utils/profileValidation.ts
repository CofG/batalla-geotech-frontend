import type { CandidateProfile } from '@/types/recruitment.ts';

export const DNI_REGEX = /^\d{8}$/;

export function isValidDni(dni?: string | null): boolean {
  return DNI_REGEX.test((dni ?? '').trim());
}

export interface SplitCandidateNamesResult {
  firstName: string;
  secondName: string;
  paternalLastName: string;
  maternalLastName: string;
}

export interface ComposedCandidateNames extends SplitCandidateNamesResult {
  lastName: string;
  fullName: string;
}

/**
 * Safely splits candidate names from explicit backend fields or falls back to
 * splitting legacy firstName/lastName/fullName fields so existing profiles render cleanly.
 */
export function splitCandidateNames(
  profile?: Partial<CandidateProfile> | null,
  fallbackFullName?: string
): SplitCandidateNamesResult {
  const rawFirst = (profile?.firstName ?? '').trim();
  const rawSecond = (profile?.secondName ?? '').trim();
  const rawPaternal = (profile?.paternalLastName ?? '').trim();
  const rawMaternal = (profile?.maternalLastName ?? '').trim();
  const rawLast = (profile?.lastName ?? '').trim();

  let firstName = rawFirst;
  let secondName = rawSecond;
  if (rawFirst && !rawSecond) {
    const firstParts = rawFirst.split(/\s+/).filter(Boolean);
    firstName = firstParts[0] || '';
    secondName = firstParts.slice(1).join(' ');
  }

  let paternalLastName = rawPaternal;
  let maternalLastName = rawMaternal;
  if (!rawPaternal && !rawMaternal && rawLast) {
    const lastParts = rawLast.split(/\s+/).filter(Boolean);
    paternalLastName = lastParts[0] || '';
    maternalLastName = lastParts.slice(1).join(' ');
  }

  // Fallback to fullName only when profile lacks both first and last names
  if (!firstName && !paternalLastName && fallbackFullName?.trim()) {
    const parts = fallbackFullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      firstName = parts[0];
    } else if (parts.length === 2) {
      firstName = parts[0];
      paternalLastName = parts[1];
    } else if (parts.length === 3) {
      firstName = parts[0];
      paternalLastName = parts[1];
      maternalLastName = parts[2];
    } else if (parts.length >= 4) {
      firstName = parts[0];
      secondName = parts[1];
      paternalLastName = parts[2];
      maternalLastName = parts.slice(3).join(' ');
    }
  }

  return {
    firstName,
    secondName,
    paternalLastName,
    maternalLastName,
  };
}

/**
 * Composes backward-compatible lastName and fullName from split fields.
 */
export function composeCandidateNames(
  parts: SplitCandidateNamesResult
): ComposedCandidateNames {
  const firstName = parts.firstName.trim();
  const secondName = parts.secondName.trim();
  const paternalLastName = parts.paternalLastName.trim();
  const maternalLastName = parts.maternalLastName.trim();
  const lastName = `${paternalLastName} ${maternalLastName}`.trim();
  const fullName = [firstName, secondName, paternalLastName, maternalLastName]
    .filter(Boolean)
    .join(' ');

  return {
    firstName,
    secondName,
    paternalLastName,
    maternalLastName,
    lastName,
    fullName,
  };
}

/**
 * Checks whether a candidate profile has every mandatory field completed.
 * Shared across frontend and backend with zero DOM or database dependencies.
 */
export function isCandidateProfileComplete(
  profile: Partial<CandidateProfile> | null | undefined
): boolean {
  if (!profile) return false;
  const hasDni = isValidDni(profile.dni);
  const hasSurnames =
    (Boolean(profile.paternalLastName?.trim()) &&
      Boolean(profile.maternalLastName?.trim())) ||
    Boolean(profile.lastName?.trim());
  const hasBase =
    hasDni &&
    Boolean(profile.firstName?.trim()) &&
    hasSurnames &&
    Boolean(profile.email?.trim()) &&
    Boolean(profile.phone?.trim()) &&
    Boolean(profile.gender?.trim()) &&
    Boolean(profile.birthDate?.trim()) &&
    Boolean(profile.cityResidence?.trim()) &&
    Boolean(profile.disabilityDeclaration?.trim());

  if (!hasBase) return false;
  if (profile.disabilityDeclaration === 'Con discapacidad declarada') {
    return Boolean(profile.disabilityDetails?.trim());
  }
  return true;
}
