import js from '@eslint/js'
import globals from 'globals'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-ssr']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs['recommended-latest'],
      jsxA11y.flatConfigs.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Pendiente de ir poniendo tipos: avisa, pero no da error
      '@typescript-eslint/no-explicit-any': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true, allowExportNames: ['useProfileStore'] }],
      // Solo se usa al abrir una ventana, donde el foco tiene que entrar en ella
      'jsx-a11y/no-autofocus': 'off',
      // En nuestros componentes «role» es el rol del juego, no el de accesibilidad
      'jsx-a11y/aria-role': ['error', { ignoreNonDOM: true }],
      // Las pestañas se recorren con las flechas: el foco va en cada una, no en la lista
      'jsx-a11y/interactive-supports-focus': 'off',
      // El registro de la partida se desplaza con el teclado
      'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'log'], tags: [] }],
      // Escuchar teclas en un contenedor está bien; que algo que no es un botón responda al clic, no
      'jsx-a11y/no-static-element-interactions': ['error', { handlers: ['onClick'] }],
      'jsx-a11y/no-noninteractive-element-interactions': ['error', { handlers: ['onClick'] }],
      'jsx-a11y/label-has-associated-control': ['error', { depth: 4 }],
    },
  },
])
