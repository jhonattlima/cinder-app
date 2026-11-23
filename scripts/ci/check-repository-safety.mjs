import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';

const repositoryRoot = resolve(import.meta.dirname, '../..');
const trackedFiles = execFileSync('git', ['ls-files', '-z'], {
  cwd: repositoryRoot,
  encoding: 'utf8',
}).split('\0').filter(Boolean);

const findings = [];
const approvedCoordinateFixtures = new Set(['supabase/seed.sql']);
const textExtensions = /\.(?:env|example|json|ya?ml|toml|ini|conf|sql|ts|tsx|js|mjs|cjs|md|txt)$/i;

function report(category, file) {
  findings.push(`${category}: ${file}`);
}

function isPlaceholder(value) {
  return value === '' || /^(?:your[-_]|example|placeholder|change[-_]?me|<[^>]+>|\$\{[^}]+\})/i.test(value);
}

for (const file of trackedFiles) {
  const name = basename(file);
  if (name.endsWith('.csv')) {
    report('raw CSV export', file);
    continue;
  }

  if (name.startsWith('.env') && name !== '.env.example') {
    report('non-example environment file', file);
    continue;
  }

  if (!textExtensions.test(file)) continue;
  const contents = readFileSync(resolve(repositoryRoot, file), 'utf8');

  if (/-----BEGIN(?: [A-Z]+)? PRIVATE KEY-----|\bsb_secret_[A-Za-z0-9_-]+|\bservice_role\b\s*[:=]\s*(?!your|example|placeholder|<|\$\{|['\"]?(?:your|example|placeholder))/i.test(contents)) {
    report('credential material', file);
  }

  for (const line of contents.split(/\r?\n/)) {
    const assignment = line.match(/^\s*([A-Z][A-Z0-9_]*(?:PASSWORD|SECRET|PRIVATE_KEY|SERVICE_ROLE)[A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (assignment && !isPlaceholder(assignment[2].replace(/^['\"]|['\"]$/g, ''))) {
      report('credential assignment', file);
      break;
    }
  }

  if (/(?:latitude|longitude|coordinates?|approximate_point)\s*[:=]/i.test(contents) &&
      /(?:fixture|seed|mock|sample)/i.test(file) &&
      !approvedCoordinateFixtures.has(file)) {
    report('unapproved coordinate-bearing fixture', file);
  }
}

if (findings.length > 0) {
  console.error('Repository safety check failed. Remove the flagged category or use an approved synthetic fixture.');
  for (const finding of findings) console.error(`- ${finding}`);
  process.exitCode = 1;
} else {
  console.log('Repository safety check passed: tracked files contain only approved synthetic fixture data.');
}
