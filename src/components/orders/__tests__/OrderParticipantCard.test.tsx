import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrderParticipantCard } from "@/components/orders/OrderParticipantCard";

it.each(["Client", "Freelancer"] as const)("shows one role word: %s", (title) => {
  render(<OrderParticipantCard title={title} participant={{ id: "usr_1", username: "ana" }} />);

  expect(screen.getAllByText(/^(Client|Freelancer|Specialist|Buyer)$/).map((el) => el.textContent)).toEqual([title]);
});
