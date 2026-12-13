import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActionButtons } from "./ActionButtons";

const DATA_URL = "data:image/png;base64,AAAA";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(),
}));

vi.mock("../bridge", () => ({
  app: {
    SaveImage: vi.fn(),
    CopyImageToClipboard: vi.fn(),
    AlertDialog: vi.fn(),
    ExtractVariables: vi.fn(),
    CopyToClipboard: vi.fn(),
  },
}));

const props = {
  title: "Hello Snippet",
  body: "echo hi",
  language: "bash",
  snippetId: "1",
  onDelete: vi.fn(),
  onCopyWithVariables: vi.fn(),
};

async function chooseMenuItem(name: string, user = userEvent.setup()) {
  await user.click(screen.getByTitle("More options"));
  await user.click(screen.getByRole("button", { name }));
}

describe("ActionButtons image export", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { toPng } = await import("html-to-image");
    vi.mocked(toPng).mockResolvedValue(DATA_URL);
    const { app } = await import("../bridge");
    vi.mocked(app.SaveImage).mockResolvedValue("/tmp/Hello Snippet.png");
    vi.mocked(app.CopyImageToClipboard).mockResolvedValue(undefined);
  });

  it("renders the snippet image and saves it", async () => {
    const { toPng } = await import("html-to-image");
    const { app } = await import("../bridge");
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Export image...");

    await waitFor(() => expect(app.SaveImage).toHaveBeenCalledWith(DATA_URL, "Hello Snippet"));
    const node = vi.mocked(toPng).mock.calls[0][0];
    expect(node).toHaveTextContent("Hello Snippet");
    expect(node).toHaveTextContent("echo hi");
    expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Saved image to /tmp/Hello Snippet.png");
    expect(screen.queryByTestId("snippet-image")).not.toBeInTheDocument();
  });

  it("does not alert when the save dialog is canceled", async () => {
    const { app } = await import("../bridge");
    vi.mocked(app.SaveImage).mockResolvedValue("");
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Export image...");

    await waitFor(() => expect(app.SaveImage).toHaveBeenCalled());
    expect(app.AlertDialog).not.toHaveBeenCalled();
  });

  it("falls back to the app clipboard when the Clipboard API is missing", async () => {
    const { app } = await import("../bridge");
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Copy as image");

    await waitFor(() => expect(app.CopyImageToClipboard).toHaveBeenCalledWith(DATA_URL));
    expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Copied image to clipboard!");
  });

  it("reports a rendering failure", async () => {
    const { toPng } = await import("html-to-image");
    const { app } = await import("../bridge");
    vi.mocked(toPng).mockRejectedValue(new Error("boom"));
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Copy as image");

    await waitFor(() => expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Failed to export image: boom"));
    expect(app.CopyImageToClipboard).not.toHaveBeenCalled();
    expect(screen.queryByTestId("snippet-image")).not.toBeInTheDocument();
  });
});

class FakeClipboardItem {
  constructor(public items: Record<string, Promise<Blob>>) {}
  getType(type: string) {
    return this.items[type];
  }
}

describe("ActionButtons copy as image with the Clipboard API", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.stubGlobal("ClipboardItem", FakeClipboardItem);
    const { toPng } = await import("html-to-image");
    vi.mocked(toPng).mockResolvedValue(DATA_URL);
    const { app } = await import("../bridge");
    vi.mocked(app.CopyImageToClipboard).mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts the write synchronously in the click and copies the PNG blob", async () => {
    const { app } = await import("../bridge");
    const user = userEvent.setup();
    let blob: Promise<Blob> | undefined;
    const write = vi.spyOn(navigator.clipboard, "write").mockImplementation(async (items) => {
      blob = (items[0] as unknown as FakeClipboardItem).getType("image/png");
      await blob;
    });
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Copy as image", user);

    await waitFor(() => expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Copied image to clipboard!"));
    expect(write).toHaveBeenCalledTimes(1);
    const copied = await blob!;
    expect(copied.type).toBe("image/png");
    expect(copied.size).toBe(3);
    expect(app.CopyImageToClipboard).not.toHaveBeenCalled();
  });

  it("falls back to the app clipboard when the Clipboard API write fails", async () => {
    const { app } = await import("../bridge");
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "write").mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Copy as image", user);

    await waitFor(() => expect(app.CopyImageToClipboard).toHaveBeenCalledWith(DATA_URL));
    expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Copied image to clipboard!");
  });

  it("reports a rendering failure without copying", async () => {
    const { toPng } = await import("html-to-image");
    const { app } = await import("../bridge");
    vi.mocked(toPng).mockRejectedValue(new Error("boom"));
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "write").mockImplementation(async (items) => {
      await (items[0] as unknown as FakeClipboardItem).getType("image/png");
    });
    render(<ActionButtons {...props} />);

    await chooseMenuItem("Copy as image", user);

    await waitFor(() => expect(app.AlertDialog).toHaveBeenCalledWith("SnipGo", "Failed to export image: boom"));
    expect(write).toHaveBeenCalledTimes(1);
    expect(app.CopyImageToClipboard).not.toHaveBeenCalled();
  });
});
