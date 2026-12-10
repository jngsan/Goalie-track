// Lance supabase/tests/rls_test.sql sur un Postgres embarqué (PGlite), sans Docker ni projet Supabase.
// Usage : npm install, puis npm run test:rls
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');

const db = new PGlite();
await db.exec(read('scripts/supabase-stub.sql'));
for (const f of readdirSync(join(root, 'supabase/migrations')).filter(f => f.endsWith('.sql')).sort()) {
  await db.exec(read('supabase/migrations/' + f));
}
await db.exec(read('scripts/pgtap-shim.sql'));

const test = read('supabase/tests/rls_test.sql').replace(/^create extension if not exists pgtap.*$/m, '');
const results = await db.exec(test);
const lines = results.flatMap(r => r.rows.map(row => String(Object.values(row)[0] ?? ''))).filter(l => /^(ok|not ok|1\.\.|#)/.test(l));
lines.forEach(l => console.log(l));
const failed = lines.filter(l => l.startsWith('not ok') || l.startsWith('# plan')).length;
console.log(failed ? `\n${failed} problème(s).` : '\nTous les tests passent.');
process.exit(failed ? 1 : 0);
