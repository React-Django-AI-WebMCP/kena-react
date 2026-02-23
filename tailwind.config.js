/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
          brand: 'var(--text-brand)',
          'alerts-error': 'var(--text-alerts-error)',
          danger: 'var(--text-danger)',
        },
        background: {
          primary: 'var(--background-primary)',
          secondary: 'var(--background-secondary)',
          tertiary: 'var(--background-tertiary)',
          brand: 'var(--background-brand)',
        },
        border: {
          primary: 'var(--border-primary)',
          secondary: 'var(--border-secondary)',
          tertiary: 'var(--border-tertiary)',
        },
        icon: {
          primary: 'var(--icon-primary)',
          secondary: 'var(--icon-secondary)',
        },
        focusRing: {
          primary: 'var(--focusRing-primary)',
        },
      },
      borderRadius: {
        xs: '2px',
        sm: '4px',
        md: '6px',
        lg: '8px',
        xl: '12px',
      },
      boxShadow: {
        elevation100: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        elevation200: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        elevation300: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        elevation400: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        elevation500: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
      },
      fontSize: {
        t1_heading1: ['2rem', { lineHeight: '2.5rem', fontWeight: '700' }],
        t2_heading2: ['1.5rem', { lineHeight: '2rem', fontWeight: '600' }],
        t3_sub_heading_1: ['1.25rem', { lineHeight: '1.75rem', fontWeight: '600' }],
        t4_sub_heading_2: ['1.125rem', { lineHeight: '1.5rem', fontWeight: '600' }],
        t5_sub_heading_3: ['1rem', { lineHeight: '1.5rem', fontWeight: '600' }],
        t6_section_title_1: ['0.875rem', { lineHeight: '1.25rem', fontWeight: '600' }],
        t7_section_title_2: ['0.8125rem', { lineHeight: '1.25rem', fontWeight: '600' }],
        t8_section_content: ['0.9375rem', { lineHeight: '1.375rem', fontWeight: '400' }],
        t9_section_content_small: ['0.875rem', { lineHeight: '1.25rem', fontWeight: '400' }],
        t10_body_2: ['0.875rem', { lineHeight: '1.25rem', fontWeight: '400' }],
        t11_body_3: ['0.8125rem', { lineHeight: '1.25rem', fontWeight: '400' }],
        t12_body_4: ['0.75rem', { lineHeight: '1rem', fontWeight: '400' }],
        t14_caption: ['0.6875rem', { lineHeight: '1rem', fontWeight: '400' }],
        t16_label: ['0.75rem', { lineHeight: '1rem', fontWeight: '500' }],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
