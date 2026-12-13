import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type ResolvedConfig } from 'vite';

export default defineConfig(() => {
  let config: ResolvedConfig;
  return {
    plugins: [{
      name: 'public-image-scope',
      apply: 'build',
      configResolved(resolved) {
        config = resolved;
      },
      closeBundle() {
        const output = resolve(config.root, config.build.outDir);
        writeFileSync(resolve(output, '_routes.json'), JSON.stringify({
          version: 1,
          include: ['/api/*'],
          exclude: [],
        }));
      },
    }],
  };
});
