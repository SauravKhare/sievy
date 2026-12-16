/** Suggested skill categories, offered as autocomplete but not enforced. */
export const SUGGESTED_SKILL_CATEGORIES = [
  'Languages',
  'Frameworks',
  'Databases',
  'Cloud & DevOps',
  'Tools',
  'Practices',
]

/** Splits a pasted string into skill names on commas or new lines. */
export function splitSkillNames(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
}

/** Common aliases mapped to a canonical key. Keep this list small and safe. */
const ALIASES: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  k8s: 'kubernetes',
  golang: 'go',
  postgres: 'postgresql',
}

/**
 * Canonical key for a skill name: lowercase, drop parenthetical qualifiers,
 * and strip punctuation/whitespace while keeping `+` and `#` (so C, C++ and
 * C# stay distinct). `React.js`/`React JS`/`ReactJS` all become `reactjs`.
 */
function baseKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9+#]/g, '')
}

/** Every key a skill name can match on, including its `js`-stripped variant. */
export function skillKeys(name: string): Set<string> {
  const key = baseKey(name)
  const keys = new Set<string>([key])

  if (key.endsWith('js') && key.length > 2) keys.add(key.slice(0, -2))

  for (const value of [...keys]) {
    const alias = ALIASES[value]
    if (alias) keys.add(alias)
  }

  return keys
}

/** True when two names refer to the same skill (React / React.js / ReactJS). */
export function skillsMatch(a: string, b: string): boolean {
  const keysB = skillKeys(b)
  for (const key of skillKeys(a)) {
    if (keysB.has(key)) return true
  }
  return false
}
