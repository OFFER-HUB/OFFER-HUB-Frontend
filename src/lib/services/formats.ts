/**
 * Before the API had a `formats` field, the web saved them as one more deliverable: "File formats: SVG, PDF".
 * Services created then still carry that line; it is read back here so editing one moves the formats to the field.
 */
const LEGACY_PREFIX = "File formats: ";

/** Splits a service's deliverables into the real ones and the formats of an old "File formats:" line. */
export function splitLegacyFormats(deliverables: string[]): { items: string[]; formats: string[] } {
  const isFormats = (text: string): boolean => text.startsWith(LEGACY_PREFIX);
  return {
    items: deliverables.filter((text) => !isFormats(text)),
    formats: deliverables
      .filter(isFormats)
      .flatMap((text) => text.slice(LEGACY_PREFIX.length).split(","))
      .map((format) => format.trim())
      .filter(Boolean),
  };
}

/** The service's formats: the field when it has any, else those of an old deliverable line. */
export function formatsOf(service: { formats?: string[] | null; deliverables?: string[] | null }): { items: string[]; formats: string[] } {
  const { items, formats } = splitLegacyFormats(service.deliverables ?? []);
  return { items, formats: service.formats && service.formats.length > 0 ? service.formats : formats };
}
