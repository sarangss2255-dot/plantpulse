import { render, screen } from "@testing-library/react-native";
import App from "../src/app/index";

test("mobile home renders PlantPulse", async () => {
  await render(<App />);
  expect(screen.getByText("PlantPulse")).toBeTruthy();
});
