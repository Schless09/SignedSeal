export function formatDateTime(iso: string, locale = "en-US") {
  return new Date(iso).toLocaleString(locale);
}
