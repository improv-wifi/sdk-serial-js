// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startProvisioning } from "../src/provision";

// Keep the lazy dialog import from pulling Material Web into happy-dom.
vi.mock("../src/serial-provision-dialog.js", () => ({}));

const fakePort = () => ({ open: vi.fn(), close: vi.fn() });

const stubRequestPort = (requestPort: () => Promise<unknown>) => {
  vi.stubGlobal("navigator", { serial: { requestPort } });
};

const makeButton = () => {
  const button = document.createElement("div");
  document.body.appendChild(button);
  return button as unknown as Parameters<typeof startProvisioning>[0];
};

const findDialog = () =>
  document.body.querySelector("improv-wifi-serial-provision-dialog")!;

beforeEach(() => {
  vi.stubGlobal("alert", vi.fn());
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("startProvisioning", () => {
  it("opens the port, appends the dialog and re-fires closed on the button", async () => {
    const port = fakePort();
    stubRequestPort(() => Promise.resolve(port));
    const button = makeButton();
    const onButton = vi.fn();
    const onBody = vi.fn();
    button.addEventListener("closed", onButton);
    document.body.addEventListener("closed", onBody);

    await startProvisioning(button);

    expect(port.open).toHaveBeenCalledWith({ baudRate: 115200 });
    const dialog = findDialog();
    expect((dialog as any).port).toBe(port);

    const detail = { improv: true, provisioned: "yes" };
    const closed = new Promise<void>((resolve) =>
      button.addEventListener("closed", () => resolve(), { once: true }),
    );
    dialog.dispatchEvent(new CustomEvent("closed", { detail }));
    await closed;

    expect(port.close).toHaveBeenCalledTimes(1);
    expect(onButton).toHaveBeenCalledTimes(1);
    const ev = onButton.mock.calls[0][0] as CustomEvent;
    expect(ev.detail).toBe(detail);
    expect(ev.bubbles).toBe(true);
    expect(ev.composed).toBe(true);
    expect(ev.cancelable).toBe(false);
    expect(onBody).toHaveBeenCalledTimes(1);
  });

  it("returns silently when the user cancels the port picker", async () => {
    const err = new Error("none selected");
    err.name = "NotFoundError";
    stubRequestPort(() => Promise.reject(err));

    await startProvisioning(makeButton());

    expect(alert).not.toHaveBeenCalled();
    expect(findDialog()).toBeNull();
  });

  it("alerts on other requestPort errors", async () => {
    stubRequestPort(() => Promise.reject(new Error("boom")));

    await startProvisioning(makeButton());

    expect(alert).toHaveBeenCalledWith("Error: boom");
    expect(findDialog()).toBeNull();
  });

  it("returns without a dialog when no port is returned", async () => {
    stubRequestPort(() => Promise.resolve(undefined));

    await startProvisioning(makeButton());

    expect(findDialog()).toBeNull();
  });
});
