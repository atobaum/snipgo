import { useState, useRef, useCallback, useEffect } from "react";
import { toPng } from "html-to-image";
import { useClickOutside } from "../hooks/useClickOutside";
import { app } from "../bridge";
import { Variable } from "../types";
import { SnippetImage } from "./SnippetImage";
import { dataUrlToBlob, PendingClipboardImage, startClipboardImageWrite } from "../utils/imageClipboard";

type ImageExportAction = "save" | "copy";

interface ActionButtonsProps {
  title: string;
  body: string;
  language: string;
  snippetId: string;
  onDelete: () => void;
  onCopyWithVariables: (variables: Variable[]) => void;
}

export function ActionButtons({
  title,
  body,
  language,
  snippetId,
  onDelete,
  onCopyWithVariables,
}: ActionButtonsProps) {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [imageExport, setImageExport] = useState<ImageExportAction | null>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const pendingClipboardRef = useRef<PendingClipboardImage | null>(null);

  useClickOutside(
    menuRef,
    useCallback(() => setShowMoreMenu(false), []),
    showMoreMenu
  );

  // The image node only exists while an export runs, so the export starts once it is rendered.
  useEffect(() => {
    const node = imageRef.current;
    if (!imageExport || !node) return;
    const clipboard = pendingClipboardRef.current;
    pendingClipboardRef.current = null;
    const run = async () => {
      try {
        const dataUrl = await toPng(node, { pixelRatio: 2, skipFonts: true });
        if (imageExport === "save") {
          const path = await app.SaveImage(dataUrl, title);
          if (path) app.AlertDialog("SnipGo", `Saved image to ${path}`);
        } else {
          clipboard?.provide(dataUrlToBlob(dataUrl));
          if (!clipboard || !(await clipboard.written)) {
            await app.CopyImageToClipboard(dataUrl);
          }
          app.AlertDialog("SnipGo", "Copied image to clipboard!");
        }
      } catch (err) {
        clipboard?.cancel(err);
        app.AlertDialog("SnipGo", "Failed to export image: " + (err instanceof Error ? err.message : String(err)));
      } finally {
        setImageExport(null);
      }
    };
    run();
  }, [imageExport, title]);

  const startImageExport = (action: ImageExportAction) => {
    setShowMoreMenu(false);
    if (action === "copy") pendingClipboardRef.current = startClipboardImageWrite();
    setImageExport(action);
  };

  const handleCopyToClipboard = async () => {
    try {
      // Check if snippet has variables
      const variables = await app.ExtractVariables(snippetId);

      if (variables.length > 0) {
        // Has variables - show modal
        onCopyWithVariables(variables);
      } else {
        // No variables - copy raw body
        await app.CopyToClipboard(body);
        app.AlertDialog("SnipGo", "Copied to clipboard!");
      }
    } catch (err) {
      app.AlertDialog("SnipGo",
        "Failed to copy to clipboard: " +
          (err instanceof Error ? err.message : "Unknown error")
      );
    }
  };

  return (
    <div className="mt-4 flex gap-2">
      <button
        onClick={handleCopyToClipboard}
        className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
      >
        Copy to Clipboard
      </button>
      <div ref={menuRef} className="relative">
        <button
          onClick={() => setShowMoreMenu(!showMoreMenu)}
          className="px-3 py-2 bg-gray-100 text-gray-600 rounded hover:bg-gray-200"
          title="More options"
        >
          &#8942;
        </button>
        {showMoreMenu && (
          <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-10 min-w-[160px]">
            <button
              onClick={() => startImageExport("save")}
              disabled={imageExport !== null}
              className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50"
            >
              Export image...
            </button>
            <button
              onClick={() => startImageExport("copy")}
              disabled={imageExport !== null}
              className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50"
            >
              Copy as image
            </button>
            <button
              onClick={() => {
                setShowMoreMenu(false);
                onDelete();
              }}
              className="w-full px-4 py-2 text-left text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>
      {imageExport && (
        <div aria-hidden style={{ position: "fixed", left: -10000, top: 0 }}>
          <SnippetImage ref={imageRef} title={title} body={body} language={language} />
        </div>
      )}
    </div>
  );
}
