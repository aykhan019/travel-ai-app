module.exports = {
  root: true,
  extends: ['@react-native'],
  ignorePatterns: ['backend/**'],
  overrides: [
    {
      files: ['jest.setup.js', '__tests__/**/*.js', '__tests__/**/*.ts', '__tests__/**/*.tsx'],
      env: {
        jest: true,
      },
    },
  ],
  rules: {
    'react-native/no-inline-styles': 'off',
    'no-shadow': 'off',
    '@typescript-eslint/no-shadow': 'off',
  },
};
