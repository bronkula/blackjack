export default [
    {
        ignores: ['js/lib/**', 'js/require.js', 'js/text.js'],
    },
    {
        files: ['blackjack.js', 'js/main.js', 'js/partials/*.js'],
        languageOptions: {
            sourceType: 'script',
            globals: {
                define: 'readonly',
                require: 'readonly',
                window: 'readonly',
                console: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
            },
        },
        rules: {
            'no-undef': 'error',
            'no-var': 'error',
            'prefer-const': 'error',
            'no-unused-vars': ['error', { args: 'none' }],
        },
    },
    {
        files: ['blackjack.js'],
        languageOptions: {
            globals: {
                $: 'readonly',
                _: 'readonly',
                CardStack: 'readonly',
                StackCommand: 'readonly',
            },
        },
    },
    {
        files: ['tests/*.js'],
        languageOptions: { sourceType: 'commonjs' },
    },
];
