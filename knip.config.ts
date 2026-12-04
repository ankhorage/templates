import { createKnipConfig } from '@ankhorage/devtools/knip';

export default createKnipConfig({
  entry: ['.agents/skills/**/scripts/**/*.ts', 'test/grossmeisterChromiumHarness.tsx'],
  ignoreDependencies: ['@techstark/opencv-js', 'sharp'],
  ignoreFiles: [
    '.prettierrc.js',
    'eslint.config.mjs',
    'eslint.local.config.mjs',
    'paradox.config.ts',
    'prettier.local.config.js',
  ],
});
