import path from 'node:path';

// Pas de withNx : il n'ajoute que de la config webpack (ignorée par Turbopack) et une clé `eslint` que Next 16
// rejette. Turbopack lit lui-même les alias de tsconfig.base.json.
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image Docker autonome ; la racine du monorepo sert de racine de traçage (node_modules pnpm et libs/shared).
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '..'),
  poweredByHeader: false,
};

export default nextConfig;
