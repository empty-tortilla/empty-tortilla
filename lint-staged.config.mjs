export default {
  '*.{ts,tsx}': ['eslint --fix', 'prettier --write'],
  '*.{js,mjs,json,md,yaml,yml,vue,svelte}': ['prettier --write'],
};
