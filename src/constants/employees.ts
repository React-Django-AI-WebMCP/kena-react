/**
 * Mock employee list for Mentioned Employees until an employees API exists.
 * Catalog §4.1: mentioned_employees is UUID[].
 */
export const MOCK_EMPLOYEES = [
  { id: '55555555-5555-5555-5555-555555555555', name: 'Priya K' },
  { id: '66666666-6666-6666-6666-666666666666', name: 'Anisha Sharma' },
  { id: '77777777-7777-7777-7777-777777777777', name: 'Harshitha G' },
  { id: '88888888-8888-8888-8888-888888888888', name: 'Ishika P' },
] as const;
