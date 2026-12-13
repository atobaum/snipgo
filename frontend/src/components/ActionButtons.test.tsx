import { describe, it, expect, vi, beforeEach } from "vitest";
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

async function chooseMenuItem(name: string) {
  const user = userEvent.setup();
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

  it("copies the image to the clipboard", async () => {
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
