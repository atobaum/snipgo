import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { dracula } from "@uiw/codemirror-theme-dracula";
import { CodeEditor } from "./CodeEditor";
import { AppearanceContext } from "../contexts/AppearanceContext";
import { AppearanceSettings } from "../types";

const codeMirrorProps = vi.fn();

vi.mock("@uiw/react-codemirror", () => ({
  default: (props: Record<string, unknown>) => {
    codeMirrorProps(props);
    return <div data-testid="codemirror" />;
  },
}));

const base: AppearanceSettings = {
  theme: "system",
  editorTheme: "default",
  editorFontFamily: "",
  editorFontSize: 14,
  lineNumbers: true,
};

const editorProps = { body: "x", onBodyChange: vi.fn(), language: "", wordWrap: false, rawMode: false, rawContent: "" };

function renderEditor(settings: Partial<AppearanceSettings>, isDark = false, rawMode = false) {
  return render(
    <AppearanceContext.Provider value={{ settings: { ...base, ...settings }, isDark }}>
      <CodeEditor {...editorProps} rawMode={rawMode} rawContent="raw" />
    </AppearanceContext.Provider>
  );
}

const lastProps = () => codeMirrorProps.mock.calls[codeMirrorProps.mock.calls.length - 1][0];

describe("CodeEditor appearance", () => {
  beforeEach(() => codeMirrorProps.mockClear());

  it("shows line numbers by default", () => {
    render(<CodeEditor {...editorProps} />);
    expect(lastProps().basicSetup).toMatchObject({ lineNumbers: true });
    expect(lastProps().theme).toBe("light");
  });

  it("hides line numbers when turned off", () => {
    renderEditor({ lineNumbers: false });
    expect(lastProps().basicSetup).toMatchObject({ lineNumbers: false });
  });

  it("uses the built-in dark theme for the default editor theme in dark mode", () => {
    renderEditor({ editorTheme: "default" }, true);
    expect(lastProps().theme).toBe("dark");
  });

  it("uses the chosen editor theme regardless of the app theme", () => {
    renderEditor({ editorTheme: "dracula" }, false);
    expect(lastProps().theme).toBe(dracula);
  });

  it("applies the font to the raw view", () => {
    renderEditor({ editorFontFamily: "Fira Code", editorFontSize: 18 }, false, true);
    const textarea = screen.getByDisplayValue("raw");
    expect(textarea).toHaveStyle({ fontSize: "18px", fontFamily: "Fira Code" });
  });
});
