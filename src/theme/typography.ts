/**
 * Typography tokens. Use via Tailwind: text-t10_body_2, text-t1_heading1, etc.
 */
export const typography = {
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
  t13_body_4: ['0.75rem', { lineHeight: '1.125rem', fontWeight: '400' }],
  t14_caption: ['0.6875rem', { lineHeight: '1rem', fontWeight: '400' }],
  t15_caption_small: ['0.625rem', { lineHeight: '0.875rem', fontWeight: '400' }],
  t16_label: ['0.75rem', { lineHeight: '1rem', fontWeight: '500' }],
  t17_label_small: ['0.6875rem', { lineHeight: '1rem', fontWeight: '500' }],
  t18_avatar_xs: ['0.625rem', { lineHeight: '0.875rem', fontWeight: '500' }],
  t19_avatar_sm: ['0.75rem', { lineHeight: '1rem', fontWeight: '500' }],
} as const;
