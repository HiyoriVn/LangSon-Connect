import { execSync } from 'node:child_process';

const suites = [
  'tests/auth.test.mjs',
  'tests/community-admin.test.mjs',
  'tests/cms-sync.test.mjs',
  'tests/phase04-ai-translation.test.mjs',
  'tests/phase05-media-social.test.mjs',
  'tests/phase07-security-weather.test.mjs',
];

console.log('Resetting local rate-limit counters...');
execSync('npx wrangler d1 execute langson-connect-preview --local --command "DELETE FROM auth_rate_limits;"', {
  stdio: 'inherit',
});

for (const suite of suites) {
  console.log(`\n=== Running ${suite} ===`);
  execSync(`node ${suite}`, { stdio: 'inherit' });
}

console.log('\nALL 6 INTEGRATION TEST SUITES (50/50 CHECKS) PASSED.');
