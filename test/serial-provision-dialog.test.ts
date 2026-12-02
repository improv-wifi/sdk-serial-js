// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

// A device that never answers: detection rejects, as on a board that didn't boot.
vi.mock("../src/serial.js", () => ({
  ImprovSerial: class extends EventTarget {
    initialize() {
      return Promise.reject(new Error("Improv Wi-Fi Serial not detected"));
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
    const el = document.createElement("improv-wifi-serial-provision-dialog");
    el.port = {} as SerialPort;
    document.body.append(el);
    await vi.waitFor(async () => {
      await el.updateComplete;
      expect(el.shadowRoot!.textContent).toContain(
        "Improv Wi-Fi Serial not detected",
      );
    });

    expect(el.shadowRoot!.textContent).not.toContain("Connecting");
    expect(el.shadowRoot!.textContent).toContain("Close");
  });
});
