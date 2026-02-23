/**
 * Environment config. VITE_API_BASE_URL points to backend /api (Catalog §1).
 */
export const env = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? '',
};
