// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { it, expect, afterEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { Lab } from "../frontend/src/Lab";
import { defaults } from "../shared/catalog";
import { Auth } from "../frontend/src/Public";
afterEach(cleanup);
it("adds and reorders a second mistake", () => {
  const d = {
    projects: [{ id: 1, name: "Demo", settings: defaults, workflows: [] }],
    profiles: [],
    capabilities: [{ ...defaults, supported: true }],
  };
  const { container } = render(
    <MemoryRouter>
      <Lab d={d} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Repeated submission" }));
  fireEvent.click(screen.getAllByLabelText("Move up")[1]);
  expect(container.querySelector(".step .text")?.textContent).toBe(
    "Repeated submission",
  );
});
it("rejects weak registration passwords before submission", async () => {
  render(
    <MemoryRouter>
      <Auth mode="register" />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(await screen.findByText(/too small.*10/i)).toBeDefined();
});
