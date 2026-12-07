/**
 * Rear-camera QR scanner controller powered by html5-qrcode.
 * Guarantees safe stream teardown on cancel, unmount, or successful scan.
 */
export class CanteenQrScanner {
  constructor(elementId) {
    this.elementId = elementId;
    this.instance = null;
    this.isRunning = false;
    this.scanLocked = false;
  }

  async start({ onDecode, onStatus, onError }) {
    await this.stop();
    this.scanLocked = false;

    if (typeof window.Html5Qrcode === "undefined") {
      onStatus?.("QR library unavailable. Use 'Enter Code' below.");
      onError?.("Unable to load camera QR scanner. Please use manual code entry.");
      return false;
    }

    const container = document.getElementById(this.elementId);
    if (!container) return false;
    container.innerHTML = "";

    this.instance = new window.Html5Qrcode(this.elementId);
    const config = {
      fps: 10,
      qrbox: { width: 220, height: 220 },
      aspectRatio: 1.0,
    };

    const handleSuccess = (decodedText) => {
      if (this.scanLocked) return;
      this.scanLocked = true;
      Promise.resolve(onDecode?.(String(decodedText || "").trim())).then((accepted) => {
        if (!accepted) {
          // Unlock after a brief pause so user can re-aim at the right QR
          setTimeout(() => {
            this.scanLocked = false;
          }, 1200);
        }
      });
    };

    try {
      onStatus?.("Requesting rear camera permission...");
      await this.instance.start(
        { facingMode: "environment" },
        config,
        handleSuccess,
        () => {}
      );
      this.isRunning = true;
      onStatus?.("Camera active — align canteen QR inside the frame");
      return true;
    } catch {
      // Fallback: pick first available camera (e.g., laptop webcam)
      try {
        const cameras = await window.Html5Qrcode.getCameras();
        if (cameras && cameras.length > 0) {
          const preferred =
            cameras.find((c) => /back|rear|environment/i.test(c.label)) ||
            cameras[cameras.length - 1];
          await this.instance.start(preferred.id, config, handleSuccess, () => {});
          this.isRunning = true;
          onStatus?.("Camera active — align canteen QR inside the frame");
          return true;
        }
      } catch {
        // Fall through to friendly permission message
      }

      this.isRunning = false;
      onStatus?.("Camera permission denied or no camera detected.");
      onError?.(
        "Camera access unavailable. Allow camera permission or tap 'Enter Code' to test."
      );
      return false;
    }
  }

  async stop() {
    this.scanLocked = true;
    if (this.instance) {
      try {
        if (this.isRunning) {
          await this.instance.stop();
        }
      } catch {
        // Ignore stop errors if stream was already closed
      }
      try {
        this.instance.clear();
      } catch {
        // Ignore clear errors
      }
      this.instance = null;
    }
    this.isRunning = false;
  }
}
