import { describe, expect, it } from "vitest";
import { SERVICE_FORM_ERROR as ERROR } from "@/constants/service-form-copy";
import { toServiceFormValues, toServicePayload } from "@/lib/services/service-form-mapping";
import { serviceFormSchema, type ServiceFormValues } from "@/lib/services/service-form.schema";
import type { Service } from "@/types/service.types";

const VALUES: ServiceFormValues = {
  title: "Landing page in Next.js",
  category: "WEB_DEVELOPMENT",
  description: "A one-page landing site built with Next.js and Tailwind.",
  deliverables: [{ text: "Responsive landing page" }],
  acceptanceCriteria: [{ text: "Works on mobile 390px" }],
  formats: [],
  deliveryDays: "5",
  revisionsIncluded: 2,
  price: "280",
  payInMilestones: false,
  milestones: [],
};

function messages(changes: Partial<ServiceFormValues>): string[] {
  const result = serviceFormSchema.safeParse({ ...VALUES, ...changes });
  return result.success ? [] : result.error.issues.map(({ message }) => message);
}

describe("service form rules", () => {
  it.each([
    ["10.55", [ERROR.price]],
    ["10.56", []],
    ["10.567", [ERROR.decimals]],
    ["", [ERROR.price]],
  ])("price %s", (price, expected) => expect(messages({ price })).toEqual(expected));

  it.each([
    ["0", [ERROR.deliveryDays]],
    ["1", []],
    ["365", []],
    ["366", [ERROR.deliveryDays]],
    ["2.5", [ERROR.deliveryDays]],
    ["", [ERROR.deliveryDays]],
  ])("delivery time %s", (deliveryDays, expected) => expect(messages({ deliveryDays })).toEqual(expected));

  it("needs 1 to 10 criteria and at least one included item", () => {
    const criteria = (total: number): { text: string }[] => Array.from({ length: total }, (_, i) => ({ text: `Check ${i}` }));
    expect(messages({ acceptanceCriteria: [] })).toEqual([ERROR.noCriteria]);
    expect(messages({ acceptanceCriteria: criteria(10) })).toEqual([]);
    expect(messages({ acceptanceCriteria: criteria(11) })).toHaveLength(1);
    expect(messages({ deliverables: [] })).toEqual([ERROR.noDeliverables]);
  });

  it("limits the formats by length and by number", () => {
    expect(messages({ formats: ["x".repeat(20)] })).toEqual([]);
    expect(messages({ formats: ["x".repeat(21)] })).toEqual([ERROR.format]);
    expect(messages({ formats: Array.from({ length: 11 }, (_, i) => `F${i}`) })).toHaveLength(1);
    expect(messages({ formats: Array.from({ length: 10 }, (_, i) => `${i}`.repeat(20)) })).toEqual([]);
  });
});

describe("what is sent to the API", () => {
  const send = (changes: Partial<ServiceFormValues>): ReturnType<typeof toServicePayload> =>
    toServicePayload(serviceFormSchema.parse({ ...VALUES, ...changes }));

  it("sends the scope with the formats in their own field, without the fields the API does not have", () => {
    expect(send({ formats: ["SVG", "PDF"] })).toEqual({
      title: VALUES.title,
      category: "WEB_DEVELOPMENT",
      description: VALUES.description,
      price: "280.00",
      deliveryDays: 5,
      deliverables: ["Responsive landing page"],
      acceptanceCriteria: [{ text: "Works on mobile 390px" }],
      revisionsIncluded: 2,
      formats: ["SVG", "PDF"],
      milestones: [],
    });
    expect(send({}).formats).toEqual([]);
  });

  it("an edited service gets its formats back as chips", () => {
    const service = { ...send({ formats: ["SVG", "PDF"] }), id: "srv_1" } as unknown as Service;
    expect(toServiceFormValues(service)).toEqual({ ...VALUES, price: "280.00", formats: ["SVG", "PDF"] });
  });

  it("a service saved with the old \"File formats:\" line gets them back as chips, and saving moves them to the field", () => {
    const old = { ...send({}), deliverables: ["Responsive landing page", "File formats: SVG, PDF"], id: "srv_1" } as unknown as Service;
    const values = toServiceFormValues(old);
    expect(values).toEqual({ ...VALUES, price: "280.00", formats: ["SVG", "PDF"] });
    expect(toServicePayload(serviceFormSchema.parse(values))).toMatchObject({ deliverables: ["Responsive landing page"], formats: ["SVG", "PDF"] });
  });

  it("the formats field wins over an old line", () => {
    const both = { ...send({}), deliverables: ["File formats: GIF"], formats: ["SVG"], id: "srv_1" } as unknown as Service;
    expect(toServiceFormValues(both)).toMatchObject({ formats: ["SVG"], deliverables: [{ text: "" }] });
  });

  it("a service from before scopes existed gets one empty line in each list", () => {
    const values = toServiceFormValues({ title: "Old", price: "50.00", deliveryDays: 3 } as Service);
    expect(values).toMatchObject({ deliverables: [{ text: "" }], acceptanceCriteria: [{ text: "" }], revisionsIncluded: 2 });
  });
});
