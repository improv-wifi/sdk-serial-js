// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

// A device that never answers: detection rejects, as on a board that didn't boot.
// Detection rejects (a device that never answers) unless a test holds it pending.
let detect: () => Promise<unknown> = () =>
  Promise.reject(new Error("Improv Wi-Fi Serial not detected"));
vi.mock("../src/serial.js", () => ({
  ImprovSerial: class extends EventTarget {
    initialize() {
      return detect();
    }
  },
}));

// happy-dom lacks attachInternals; only the rendered text matters here.
vi.mock("@material/web/dialog/dialog.js", () => ({}));
vi.mock("@material/web/iconbutton/filled-tonal-icon-button.js", () => ({}));
vi.mock("@material/web/iconbutton/icon-button.js", () => ({}));
vi.mock("@material/web/textfield/outlined-text-field.js", () => ({}));
vi.mock("@material/web/button/outlined-button.js", () => ({}));
vi.mock("@material/web/button/filled-button.js", () => ({}));
vi.mock("@material/web/progress/circular-progress.js", () => ({}));
vi.mock("@material/web/select/outlined-select.js", () => ({}));
vi.mock("@material/web/select/select-option.js", () => ({}));
vi.mock("@material/web/list/list.js", () => ({}));
vi.mock("@material/web/list/list-item.js", () => ({}));

import "../src/serial-provision-dialog";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("SerialProvisionDialog", () => {
  it("shows the detection error with a Close action instead of Connecting", async () => {
    const el = mount();
    await vi.waitFor(async () => {
      await el.updateComplete;
      expect(el.shadowRoot!.textContent).toContain(
        "Improv Wi-Fi Serial not detected",
      );
    });

    expect(el.shadowRoot!.textContent).not.toContain("Connecting");
    expect(el.shadowRoot!.textContent).toContain("Close");
  });

  it("reports a close from the error state", async () => {
    const el = mount();
    await vi.waitFor(async () => {
      await el.updateComplete;
      expect(el.shadowRoot!.textContent).toContain("not detected");
    });
    const closed = nextClosed(el);

    el.shadowRoot!.querySelector<HTMLElement>("md-outlined-button")!.click();

    expect(await closed).toEqual({
      improv: false,
      provisioned: false,
      error: true,
    });
  });

  it("reports a cancel while connecting as no error", async () => {
    detect = () => new Promise(() => {});
    const el = mount();
    await el.updateComplete;
    const closed = nextClosed(el);

    el.shadowRoot!.querySelector("md-dialog")!.dispatchEvent(
      new Event("close"),
    );

    expect(await closed).toEqual({
      improv: false,
      provisioned: false,
      error: false,
    });
  });
});

function mount() {
  const el = document.createElement("improv-wifi-serial-provision-dialog");
  el.port = {} as SerialPort;
  document.body.append(el);
  return el;
}

function nextClosed(el: HTMLElement): Promise<unknown> {
  return new Promise((resolve) =>
    el.addEventListener("closed", (e) => resolve((e as CustomEvent).detail), {
      once: true,
    }),
  );
}
