import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const typeFile = readFileSync(resolve(repositoryRoot, 'src/types/database.types.ts'), 'utf8');
const migrationFiles = execFileSync('git', ['ls-files', 'supabase/migrations'], {
  cwd: repositoryRoot,
  encoding: 'utf8',
}).trim().split('\n').filter(Boolean);

const approvedFunctions = new Map([
  ['get_my_settings', ['alias', 'radius_km', 'alias_change_available_at']],
  ['update_my_settings', ['alias', 'radius_km', 'alias_change_available_at']],
  ['get_my_onboarding_status', ['onboarding_complete']],
  ['get_my_match_opportunities', ['match_id', 'other_alias', 'lifecycle', 'created_at']],
  ['set_my_discovery_settings', ['discovery_configured', 'profile_id']],
  ['set_my_profile', ['alias', 'id']],
]);
const forbiddenContractTerms = /\b(?:private|geography|latitude|longitude|radius|distance|email|list_items|match_queue_state|import_row_diagnostics)\b/i;
const failures = [];

function fail(message) {
  failures.push(message);
}

if (!/(?:"public"|\bpublic)\s*:\s*\{/.test(typeFile) || /(?:"private"|\bprivate)\s*:\s*\{/.test(typeFile)) {
  fail('generated types must expose exactly the public schema.');
}
if (!/Tables:\s*\{\s*\[_ in never\]: never\s*\}/s.test(typeFile) ||
    !/Views:\s*\{\s*\[_ in never\]: never\s*\}/s.test(typeFile)) {
  fail('client contract must not expose public tables or views.');
}

const functionBlock = typeFile.match(/Functions:\s*\{([\s\S]*?)\n\s*}\s*\n\s*Enums:/);
if (!functionBlock) {
  fail('generated types must include the approved public RPC block.');
} else {
  const actualNames = [...functionBlock[1].matchAll(/^\s*"?([a-z_]+)"?:\s*\{/gm)].map((match) => match[1]).sort();
  const expectedNames = [...approvedFunctions.keys()].sort();
  if (actualNames.join(',') !== expectedNames.join(',')) {
    fail('public RPC allow-list differs from the approved contract.');
  }
  for (const [name, fields] of approvedFunctions) {
    const match = functionBlock[1].match(new RegExp(`"?${name}"?:\\s*\\{[\\s\\S]*?Returns:\\s*\\{([\\s\\S]*?)\\}\\[\\]`, 'm'));
    if (!match) {
      fail(`approved RPC ${name} is missing a row return contract.`);
      continue;
    }
    const actualFields = [...match[1].matchAll(/"?([a-z_]+)"?\s*:/g)].map((field) => field[1]).sort();
    if (actualFields.join(',') !== [...fields].sort().join(',')) {
      fail(`approved RPC ${name} return fields differ from its allow-list.`);
    }
  }
}

const returnedContracts = typeFile.replace(/Args:\s*\{[^}]*\}\s*;?\s*Returns:/g, 'Returns:');
if (forbiddenContractTerms.test(returnedContracts)) {
  fail('client-visible return contract contains a privacy-sensitive field or private identifier.');
}

for (const migration of migrationFiles) {
  const contents = readFileSync(resolve(repositoryRoot, migration), 'utf8');
  for (const match of contents.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.([a-z_]+)/gi)) {
    if (!approvedFunctions.has(match[1])) fail(`unapproved public RPC ${match[1]} appears in ${migration}.`);
  }
  if (/create\s+(?:table|view)\s+public\./i.test(contents)) {
    fail(`unapproved public relation appears in ${migration}.`);
  }
}

if (failures.length > 0) {
  console.error('Public-contract check failed. Keep client access limited to the approved public RPC allow-list.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Public-contract check passed: no private data surface is client-visible.');
}
