export interface PendingClipboardImage {
  provide: (png: Blob) => void;
  cancel: (reason: unknown) => void;
  written: Promise<boolean>;
}

// WebKit requires clipboard.write to start inside the user gesture, so the PNG is passed as a promise.
export function startClipboardImageWrite(): PendingClipboardImage | null {
  if (typeof ClipboardItem === "undefined" || typeof navigator.clipboard?.write !== "function") return null;
  let provide: (png: Blob) => void = () => {};
  let cancel: (reason: unknown) => void = () => {};
  const png = new Promise<Blob>((resolve, reject) => {
    provide = resolve;
    cancel = reject;
  });
  try {
    const written = navigator.clipboard.write([new ClipboardItem({ "image/png": png })]).then(
      () => true,
      () => false
    );
    return { provide, cancel, written };
  } catch {
    return null;
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",", 2);
  const type = header.match(/^data:([^;]+)/)?.[1] ?? "application/octet-stream";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
