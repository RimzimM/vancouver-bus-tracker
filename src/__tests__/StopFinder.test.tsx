import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { StopFinder } from "@/components/StopFinder";
import type { StopInfo } from "@/lib/types";

const stop: StopInfo = { id: "S2", code: "50002", name: "WB W Broadway @ Granville St", lat: 49.26, lon: -123.14 };

function Harness() {
  const [s, setS] = useState<StopInfo | null>(null);
  return <StopFinder stop={s} onSelect={setS} />;
}

beforeEach(() => {
  localStorage.clear();
  const now = Date.now() / 1000;
  global.fetch = jest.fn(async (url: RequestInfo | URL) => {
    const u = String(url);
    const body = u.startsWith("/api/stops?")
      ? { stops: [stop] }
      : {
          source: "sample",
          fetchedAt: new Date().toISOString(),
          stop,
          arrivals: [
            { tripId: "t1", routeId: "R99", route: "99", color: "F7941D", textColor: "000000", headsign: "UBC", time: now + 185, delay: 120 },
          ],
        };
    return { ok: true, status: 200, json: async () => body } as Response;
  }) as jest.Mock;
});

it("finds a stop by number, shows countdowns, and saves it", async () => {
  render(<Harness />);
  await userEvent.type(screen.getByLabelText("Find a stop"), "50002");
  await userEvent.click(await screen.findByRole("button", { name: /50002 WB W Broadway/ }));

  const list = await screen.findByRole("list", { name: "Next buses at stop 50002" });
  const item = within(list).getByRole("listitem");
  expect(item).toHaveTextContent("99");
  expect(item).toHaveTextContent("UBC");
  expect(item).toHaveTextContent("2 min late");
  expect(within(item).getByText("in 3 minutes")).toHaveClass("sr-only");

  const save = screen.getByRole("button", { name: /save/i });
  expect(save).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(save);
  expect(save).toHaveAttribute("aria-pressed", "true");
  expect(JSON.parse(localStorage.getItem("bus-tracker:saved-stops")!)[0].code).toBe("50002");

  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  const saved = screen.getByRole("region", { name: "Saved stops" });
  expect(within(saved).getByRole("button", { name: /50002/ })).toBeInTheDocument();
});

it("shows an error from the API", async () => {
  (global.fetch as jest.Mock).mockImplementation(async (url: string) =>
    url.startsWith("/api/stops?")
      ? ({ ok: true, status: 200, json: async () => ({ stops: [stop] }) } as Response)
      : ({ ok: false, status: 502, json: async () => ({ error: "Arrival times are unavailable right now." }) } as Response),
  );
  render(<Harness />);
  await userEvent.type(screen.getByLabelText("Find a stop"), "50002");
  await userEvent.click(await screen.findByRole("button", { name: /50002 WB W Broadway/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("unavailable");
});
