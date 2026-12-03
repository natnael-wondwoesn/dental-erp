/**
 * Clinics with the HMS module must record every patient's age: the Ministry reports are grouped
 * by age band. Returns the age to store (a whole number 0-150), taken from the Age field, or from
 * the birth date when only that was entered.
 */
export function requiredAge(
  age: unknown,
  dateOfBirth: unknown,
  today = new Date()
): { ok: true; age: number } | { ok: false; error: string } {
  const text = typeof age === 'number' ? String(age) : typeof age === 'string' ? age.trim() : ''
  if (text !== '') {
    if (!/^\d{1,3}$/.test(text) || Number(text) > 150) {
      return { ok: false, error: 'Age must be a whole number from 0 to 150.' }
    }
    return { ok: true, age: Number(text) }
  }
  if (typeof dateOfBirth === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateOfBirth)) {
    const dob = new Date(dateOfBirth)
    if (!Number.isNaN(dob.getTime()) && dob <= today) {
      let years = today.getUTCFullYear() - dob.getUTCFullYear()
      const beforeBirthday =
        today.getUTCMonth() < dob.getUTCMonth() ||
        (today.getUTCMonth() === dob.getUTCMonth() && today.getUTCDate() < dob.getUTCDate())
      if (beforeBirthday) years -= 1
      if (years <= 150) return { ok: true, age: years }
    }
  }
  return { ok: false, error: 'Age is required.' }
}

/**
 * Clinics with the HMS module must record Male or Female: the Ministry reports have only those
 * two columns, so "Other" or a blank would leave the patient out of the counts.
 */
export function requiredGender(
  gender: unknown
): { ok: true; gender: 'MALE' | 'FEMALE' } | { ok: false; error: string } {
  if (gender === 'MALE' || gender === 'FEMALE') return { ok: true, gender }
  return { ok: false, error: 'Gender (Male or Female) is required.' }
}
