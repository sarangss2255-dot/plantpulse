import { render, screen } from "@testing-library/react";
import Page from "./page";

test("home page renders PlantPulse heading", () => {
  render(<Page />);
  expect(screen.getByRole("heading", { name: /plantpulse/i })).toBeInTheDocument();
});
