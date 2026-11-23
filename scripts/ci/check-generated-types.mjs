import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const generatedTypesPath = resolve(repositoryRoot, 'src/types/database.types.ts');
const supabaseBinary = resolve(repositoryRoot, 'node_modules/.bin/supabase');

const generated = spawnSync(
  supabaseBinary,
  ['gen', 'types', 'typescript', '--local', '--schema', 'public'],
  { cwd: repositoryRoot, encoding: 'utf8' },
);

if (generated.error || generated.status !== 0) {
  console.error('Generated-type check failed: local Supabase type generation did not complete.');
  process.exitCode = 1;
} else if (generated.stdout !== readFileSync(generatedTypesPath, 'utf8')) {
  console.error('Generated-type check failed: src/types/database.types.ts is stale.');
  console.error('Remediation: run npm run supabase:types after resetting the local Supabase stack.');
  process.exitCode = 1;
} else {
  console.log('Generated-type check passed: public-schema contract matches the local stack.');
}
