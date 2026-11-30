/** Professional clinical palette: deep blue primary, teal accent, slate neutrals,
 *  muted semantic colours (no neon, no gradients). */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF5FA', 100: '#D9E8F3', 200: '#B5D1E6', 300: '#87B3D3', 400: '#5690BB',
          500: '#2F72A3', 600: '#1F5A88', 700: '#194A70', 800: '#153E5C', 900: '#12324A',
        },
        accent: { 50: '#EBF6F6', 100: '#D0E9EA', 500: '#1B7F86', 600: '#166A70', 700: '#12565B' },
        success: { 50: '#EDF6F1', 100: '#D3E9DD', 500: '#2E7D5B', 600: '#256849', 700: '#1D533A' },
        warning: { 50: '#FBF5E8', 100: '#F4E4BD', 500: '#B7791F', 600: '#975F14', 700: '#7A4C10' },
        danger: { 50: '#FBEFEE', 100: '#F2D3D0', 500: '#B4443C', 600: '#963730', 700: '#782B26' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Noto Sans', 'Noto Sans Devanagari', 'sans-serif'],
      },
      boxShadow: { card: '0 1px 2px rgba(15, 23, 42, 0.05), 0 1px 3px rgba(15, 23, 42, 0.04)' },
    },
  },
  plugins: [],
};
