import nx from '@nx/eslint-plugin';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// La config racine n'est pas reprise : elle charge sa propre copie de typescript-eslint (8.46), en conflit avec
// celle d'eslint-config-next (^8.56). On garde la règle de frontières NX de la racine.
const config = [
  ...nextVitals,
  ...nextTypescript,
  ...nx.configs['flat/base'],
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          depConstraints: [{ sourceTag: '*', onlyDependOnLibsWithTags: ['*'] }],
        },
      ],
    },
  },
  {
    ignores: ['.next/**/*', 'next-env.d.ts'],
  },
];

export default config;
