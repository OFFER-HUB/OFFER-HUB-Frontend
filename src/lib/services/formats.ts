/**
 * The API has no field for file formats, so they travel as one more deliverable:
 * "File formats: SVG, PDF". That also puts them in the scope copied to each order.
 */
const PREFIX = "File formats: ";

export const formatsToDeliverable = (formats: string[]): string => PREFIX + formats.join(", ");

/** Takes the line of the formats out of a service's deliverables. */
export function splitDeliverables(deliverables: string[]): { items: string[]; formats: string[] } {
  const isFormats = (text: string): boolean => text.startsWith(PREFIX);
  return {
    items: deliverables.filter((text) => !isFormats(text)),
    formats: deliverables
      .filter(isFormats)
      .flatMap((text) => text.slice(PREFIX.length).split(","))
      .map((format) => format.trim())
      .filter(Boolean),
  };
}
