import type { SerialLaunchButton } from "./serial-launch-button.js";

export const startProvisioning = async (button: SerialLaunchButton) => {
  import("./serial-provision-dialog.js");
  let port: SerialPort | undefined;
  try {
    port = await navigator.serial.requestPort();
  } catch (err: any) {
    if ((err as DOMException).name === "NotFoundError") {
      return;
    }
    alert(`Error: ${err.message}`);
    return;
  }

  if (!port) {
    return;
  }

  await port.open({ baudRate: button.baudRate });

  const el = document.createElement("improv-wifi-serial-provision-dialog");
  el.port = port;
  el.addEventListener(
    "closed",
    async (ev: any) => {
      await port!.close();
      // Inlined instead of using util/fire-event on purpose: anything shared
      // between this entry code and the lazily loaded dialog chunk gets
      // hoisted into the entry, making the dialog chunk import the entry. CDNs
      // that redirect a version-range URL then evaluate the entry twice, and
      // its customElements.define throws.
      button.dispatchEvent(
        new CustomEvent("closed", {
          bubbles: true,
          cancelable: false,
          composed: true,
          detail: ev.detail,
        }),
      );
    },
    { once: true },
  );
  document.body.appendChild(el);
};
