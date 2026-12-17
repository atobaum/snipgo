import { useContext } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { languageExtensions } from "../constants/editor";
import { editorTheme } from "../constants/appearance";
import { AppearanceContext } from "../contexts/AppearanceContext";

interface CodeEditorProps {
  body: string;
  onBodyChange: (value: string) => void;
  language: string;
  wordWrap: boolean;
  rawMode: boolean;
  rawContent: string;
}

export function CodeEditor({
  body,
  onBodyChange,
  language,
  wordWrap,
  rawMode,
  rawContent,
}: CodeEditorProps) {
  const { settings, isDark } = useContext(AppearanceContext);
  const languageExtension = language
    ? languageExtensions[language.toLowerCase()]
    : undefined;
  const fontSize = `${settings.editorFontSize}px`;
  const fontFamily = settings.editorFontFamily || undefined;

  if (rawMode) {
    return (
      <textarea
        value={rawContent}
        readOnly
        className="w-full h-full p-4 font-mono text-sm border-none outline-none resize-none"
        style={{ whiteSpace: wordWrap ? "pre-wrap" : "pre", fontSize, fontFamily }}
      />
    );
  }

  return (
    <CodeMirror
      value={body}
      onChange={onBodyChange}
      extensions={[
        ...(languageExtension ? [languageExtension] : []),
        ...(wordWrap ? [EditorView.lineWrapping] : []),
        EditorView.theme({
          "&": { height: "100%", fontSize },
          ".cm-scroller": { overflow: "auto", ...(fontFamily ? { fontFamily } : {}) },
        }),
      ]}
      theme={editorTheme(settings.editorTheme, isDark)}
      basicSetup={{
        lineNumbers: settings.lineNumbers,
        foldGutter: true,
        dropCursor: false,
        allowMultipleSelections: false,
      }}
      style={{ height: "100%" }}
    />
  );
}
