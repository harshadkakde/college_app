export interface MigrationAnalysis {
  checksumSha256: string;
  expectedTables: string[];
  destructiveStatements: string[];
  hasDestructiveSql: boolean;
  driftNotes: string;
}

const DESTRUCTIVE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'DROP TABLE', regex: /\bdrop\s+table\b/gi },
  { label: 'DROP SCHEMA', regex: /\bdrop\s+schema\b/gi },
  { label: 'TRUNCATE', regex: /\btruncate\b/gi },
  { label: 'DELETE FROM', regex: /\bdelete\s+from\b/gi },
  { label: 'ALTER TABLE ... DROP COLUMN', regex: /\balter\s+table\b[\s\S]{0,80}\bdrop\s+column\b/gi },
];

export async function analyzeMigrationSql(
  sql: string,
  existingPublicTables: string[]
): Promise<MigrationAnalysis> {
  const bytes = new TextEncoder().encode(sql.trim());
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  const checksumSha256 = Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const tableMatches = Array.from(
    sql.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-zA-Z0-9_]+)/gi)
  ).map((m) => m[1].toLowerCase());

  const expectedTables = Array.from(new Set(tableMatches));
  const destructiveStatements: string[] = [];

  for (const pat of DESTRUCTIVE_PATTERNS) {
    if (pat.regex.test(sql)) {
      destructiveStatements.push(pat.label);
    }
  }

  const alreadyExists = expectedTables.filter((t) => existingPublicTables.includes(t));
  const netNew = expectedTables.filter((t) => !existingPublicTables.includes(t));

  const driftNotes = [
    netNew.length > 0 ? `New tables to create: ${netNew.join(', ')}.` : 'No new tables detected.',
    alreadyExists.length > 0 ? `Already present in public: ${alreadyExists.join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    checksumSha256,
    expectedTables,
    destructiveStatements,
    hasDestructiveSql: destructiveStatements.length > 0,
    driftNotes,
  };
}
