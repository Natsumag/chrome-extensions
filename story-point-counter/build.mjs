import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync } from 'fs';

// .env を手動でパース（dotenv 不要）
function loadEnv() {
  try {
    const raw = readFileSync('.env', 'utf-8');
    return Object.fromEntries(
      raw
        .split('\n')
        .filter((line) => line.trim() && !line.startsWith('#'))
        .map((line) => line.split('=').map((s) => s.trim()))
        .filter(([key]) => key)
    );
  } catch {
    return {};
  }
}

const env = loadEnv();

const define = {
  JIRA_SP_FIELD: JSON.stringify(env['JIRA_SP_FIELD'] ?? 'customfield_10005'),
};

mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: ['src/content.ts', 'src/popup.ts'],
  bundle: true,
  outdir: 'dist',
  format: 'iife',
  define,
});

for (const file of ['popup.html', 'popup.css', 'manifest.json']) {
  copyFileSync(`public/${file}`, `dist/${file}`);
}

console.log('Build complete!');
