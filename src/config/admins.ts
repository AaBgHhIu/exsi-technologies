export const ADMIN_EMAILS = [
  "tbabhimanue06@gmail.com",
  "tbabhimanue6@gmail.com",
  "basilthankachan274@gmail.com",
];

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && ADMIN_EMAILS.includes(email.toLowerCase().trim()));
}
