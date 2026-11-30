import { execSync } from 'node:child_process';

const [planArg, scriptArg = 'build'] = process.argv.slice(2);
const allowedPlans = new Set(['dev_open', 'free', 'full']);

if (!allowedPlans.has(planArg)) {
  console.error('Uso: node scripts/run-with-plan.mjs <dev_open|free|full> [scriptNpm]');
  process.exit(1);
}

const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
console.log(`[Plano] Executando "npm run ${scriptArg}" com VITE_APP_PLAN=${planArg}...`);

execSync(`${npmBin} run ${scriptArg}`, {
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_APP_PLAN: planArg,
  },
});
