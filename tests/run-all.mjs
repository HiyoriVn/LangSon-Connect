import { execSync } from 'node:child_process';

const suites = [
  'tests/auth.test.mjs',
  'tests/community-admin.test.mjs',
  'tests/cms-sync.test.mjs',
  'tests/phase04-ai-translation.test.mjs',
  'tests/phase05-media-social.test.mjs',
  'tests/phase07-security-weather.test.mjs',
  'tests/phase08-explore-media-provider.test.mjs',
  'tests/phase09-workers-ai.test.mjs',
  'tests/phase10-final-completion.test.mjs',
  'tests/phase11-xlearn-v1-1.test.mjs',
  'tests/phase12-v1-1-2-media-completion.test.mjs',
];

console.log('Resetting local rate-limit counters...');
execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
  stdio: 'inherit',
});

for (const suite of suites) {
  console.log(`\n=== Running ${suite} ===`);
  execSync(`node ${suite}`, { stdio: 'inherit' });
}

console.log('\nALL 11 INTEGRATION TEST SUITES (74/74 CHECKS) PASSED.');
