import { readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type ResolvedConfig } from 'vite';
import { isHeldImage } from './src/publication';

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
        const heldRoutes: string[] = [];
        for (const folder of ['assets/lessons', 'assets/livelihood']) {
          const directory = resolve(output, folder);
          for (const file of readdirSync(directory, { withFileTypes: true })) {
            if (file.isFile() && isHeldImage('/' + folder + '/' + file.name)) {
              heldRoutes.push('/' + folder + '/' + file.name);
              unlinkSync(resolve(directory, file.name));
            }
          }
        }
        writeFileSync(resolve(output, '_routes.json'), JSON.stringify({
          version: 1,
          include: ['/api/*', ...heldRoutes],
          exclude: [],
        }));
      },
    }],
  };
});
