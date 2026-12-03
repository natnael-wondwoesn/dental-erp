export type DiseaseInput = { name?: string; code?: string; isActive?: boolean }

/** Name is required when creating; on update only the fields sent are changed. */
export function parseDiseaseInput(
  body: unknown,
  creating: boolean
): { ok: true; value: DiseaseInput } | { ok: false; error: string } {
  const raw = (body ?? {}) as Record<string, unknown>
  const value: DiseaseInput = {}
  if (raw.name !== undefined) {
    const name = typeof raw.name === 'string' ? raw.name.trim() : ''
    if (!name || name.length > 190) {
      return { ok: false, error: 'Enter the disease name (up to 190 characters).' }
    }
    value.name = name
  } else if (creating) {
    return { ok: false, error: 'Enter the disease name (up to 190 characters).' }
  }
  if (raw.code !== undefined) {
    const code = typeof raw.code === 'string' ? raw.code.trim() : ''
    if (code.length > 40) return { ok: false, error: 'The code is limited to 40 characters.' }
    value.code = code
  }
  if (raw.isActive !== undefined) {
    if (typeof raw.isActive !== 'boolean')
      return { ok: false, error: 'isActive must be true or false.' }
    value.isActive = raw.isActive
  }
  if (!creating && Object.keys(value).length === 0) {
    return { ok: false, error: 'Nothing to update.' }
  }
  return { ok: true, value }
}
