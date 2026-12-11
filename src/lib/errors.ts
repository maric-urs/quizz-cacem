export function supabaseErrorText(error: unknown): string {
  if (!error || typeof error !== 'object') return ''
  const e = error as { message?: string; details?: string; hint?: string; code?: string }
  return [e.message, e.details, e.hint, e.code].filter(Boolean).join(' ')
}

export function supabaseErrorIncludes(error: unknown, needle: string): boolean {
  return supabaseErrorText(error).toUpperCase().includes(needle.toUpperCase())
}