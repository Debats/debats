type PublishedSkill = { id: string; display_name: string }

/**
 * The skills of the account the agent is given, found by name, at their
 * latest version: a version the site publishes reaches the next session
 * without the agent being touched. One missing stops the setup, rather than
 * leave the agent without its method.
 */
export function skillsNamed(published: readonly PublishedSkill[], wanted: readonly string[]) {
  const matched = wanted.map((name) => ({
    name,
    skill: published.find((skill) => skill.display_name === name),
  }))
  const missing = matched.filter(({ skill }) => !skill).map(({ name }) => name)
  if (missing.length > 0) throw new Error(`Skills missing from the account: ${missing.join(', ')}`)
  return matched.flatMap(({ skill }) =>
    skill ? [{ type: 'custom' as const, skill_id: skill.id }] : [],
  )
}
