import { createKnipConfig } from '@ankhorage/devtools/knip';

export default createKnipConfig({
  entry: ['.agents/skills/**/scripts/**/*.ts', 'test/grossmeisterChromiumHarness.tsx'],
  // The ZORA screen recognizer resolves these optional Utility image engines through createRequire.
  ignoreDependencies: ['@techstark/opencv-js', 'sharp'],
  ignoreFiles: [
    '.prettierrc.js',
    'eslint.config.mjs',
    'eslint.local.config.mjs',
    'paradox.config.ts',
    'prettier.local.config.js',
  ],
});
