/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                govBlue: '#003366',
                govGold: '#B8860B',
                govRed: '#8B0000',
                govGreen: '#006400',
                bgLight: '#F3F4F6',
            },
        },
    },
    plugins: [],
}
