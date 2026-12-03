import { render, screen } from "@testing-library/react";
import AppProvider from "../../components/mantine-provider";
import DemoPage from "./page";

test("mantine and shadcn components coexist on one screen", () => {
  render(<AppProvider><DemoPage /></AppProvider>);
  expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/due date/i)).toBeInTheDocument();
});
