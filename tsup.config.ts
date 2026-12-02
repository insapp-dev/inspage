import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/builder/styles.css'],
  format: ['esm', 'cjs'],
  outExtension({ format }) {
    return { js: format === 'cjs' ? '.cjs' : '.js' };
  },
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  // react / react-dom / react-bootstrap / bootstrap 是 peer 依赖，不打包进产物
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react-bootstrap', 'bootstrap'],
});
