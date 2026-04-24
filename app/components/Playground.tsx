"use client";

import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import type { Monaco } from "@monaco-editor/react";
import {
  getNpmTypeDefsAction,
  type NpmTypeDefRequest,
  type NpmTypeDefResult,
} from "@/app/actions/getNpmTypeDefsAction";
import {
  executeSnippetAction,
  type ExecuteSnippetResult,
} from "@/app/actions/executeSnippetAction";
import { formatRunLogLine } from "@/app/lib/formatRunLogs";
import { snippets, type Snippet } from "@/app/lib/examples";

const playgroundPackages: NpmTypeDefRequest[] = [
  {
    packageName: "freestyle",
    version: "0.1.49",
    typeDefPath: "index.d.mts",
    moduleName: "freestyle",
  },
];

export default function Playground() {
  const [selectedSnippetId, setSelectedSnippetId] = useState(snippets[0].id);
  const selectedSnippet = useMemo(
    () => snippets.find((s) => s.id === selectedSnippetId) ?? snippets[0],
    [selectedSnippetId],
  );
  const [editorValue, setEditorValue] = useState(selectedSnippet.code);
  const [editorTheme, setEditorTheme] = useState<"vs" | "vs-dark" | null>(null);
  const [packageTypeDefs, setPackageTypeDefs] = useState<
    NpmTypeDefResult[] | null
  >(null);
  const [monacoInstance, setMonacoInstance] = useState<Monaco | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [runOutput, setRunOutput] = useState<ExecuteSnippetResult | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Derive a color palette from the current theme so inline styles react to dark/light mode.
  const dark = editorTheme === "vs-dark";
  const c = {
    bg: dark ? "#1e1e1e" : "#ffffff",
    fg: dark ? "#d4d4d4" : "#1a1a1a",
    divider: dark ? "#2f2f2f" : "#e2e2e2",
    muted: dark ? "#252526" : "#f7f7f7",
    subtle: dark ? "#9a9a9a" : "#6a6a6a",
    hover: dark ? "#2a2d2e" : "#f2f2f2",
    active: dark ? "#37373d" : "#ebebeb",
  };

  // Sync Monaco editor theme with OS dark mode preference.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = (isDark: boolean) =>
      setEditorTheme(isDark ? "vs-dark" : "vs");
    const onChange = (e: MediaQueryListEvent) => applyTheme(e.matches);
    applyTheme(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Track viewport width to switch between desktop and mobile layouts.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const applyMobile = (mobile: boolean) => setIsMobile(mobile);
    const onChange = (e: MediaQueryListEvent) => applyMobile(e.matches);
    applyMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Fetch type definitions for npm packages so Monaco can provide IntelliSense.
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const defs = await getNpmTypeDefsAction(playgroundPackages);
        if (mounted) setPackageTypeDefs(defs);
      } catch {
        if (mounted) setPackageTypeDefs([]);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Register the fetched type definitions with Monaco when both are ready.
  useEffect(() => {
    if (!monacoInstance || !packageTypeDefs?.length) return;

    const ts = monacoInstance.languages.typescript;
    ts.typescriptDefaults.setCompilerOptions({
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      allowNonTsExtensions: true,
      esModuleInterop: true,
    });

    const disposables = packageTypeDefs.flatMap((entry) => {
      const defs = `declare module "${entry.moduleName}" {\n${entry.typeDefs}\n}`;
      const path = `file:///node_modules/${entry.packageName}/${entry.typeDefPath}`;
      return [
        ts.typescriptDefaults.addExtraLib(defs, path),
        ts.javascriptDefaults.addExtraLib(defs, path),
      ];
    });

    return () => disposables.forEach((d) => d.dispose());
  }, [monacoInstance, packageTypeDefs]);

  function handleEditorMount(_editor: unknown, monaco: Monaco) {
    setMonacoInstance(monaco);
  }

  function handleSnippetSelect(snippet: Snippet) {
    setSelectedSnippetId(snippet.id);
    setEditorValue(snippet.code);
  }

  async function handleRunSnippet() {
    setIsRunning(true);
    setRunOutput(null);
    const result = await executeSnippetAction(editorValue);
    setRunOutput(result);
    setIsRunning(false);
  }

  // Shared output panel content — same for desktop and mobile.
  function renderOutput() {
    if (!runOutput) {
      return (
        <p style={{ margin: 0, fontSize: "0.8rem", color: c.subtle }}>
          Run a snippet to see output.
        </p>
      );
    }
    if (!runOutput.ok) {
      return (
        <p style={{ margin: 0, fontSize: "0.8rem", color: "#ef4444" }}>
          {runOutput.error}
        </p>
      );
    }
    return (
      <>
        <p
          style={{
            margin: 0,
            fontSize: "0.7rem",
            color: c.subtle,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          Result
        </p>
        <pre
          style={{
            margin: "0.35rem 0 0",
            fontSize: "0.77rem",
            lineHeight: 1.45,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {JSON.stringify(runOutput.result ?? {}, null, 2)}
        </pre>
        {runOutput.logs.length > 0 && (
          <>
            <p
              style={{
                margin: "0.75rem 0 0",
                fontSize: "0.7rem",
                color: c.subtle,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Console
            </p>
            {runOutput.logs.map((log, i) => (
              <pre
                key={i}
                style={{
                  margin: "0.2rem 0 0",
                  fontSize: "0.77rem",
                  lineHeight: 1.5,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-all",
                }}
              >
                {formatRunLogLine(log)}
              </pre>
            ))}
          </>
        )}
      </>
    );
  }

  // Shared Run button.
  const runButton = (
    <button
      type="button"
      className="run-btn"
      onClick={handleRunSnippet}
      disabled={isRunning}
      style={{
        appearance: "none",
        border: "none",
        background: c.fg,
        color: c.bg,
        borderRadius: "6px",
        padding: "0.4rem 0.85rem",
        fontSize: "0.8rem",
        fontWeight: 600,
        lineHeight: 1,
        cursor: "pointer",
      }}
    >
      {isRunning ? "Running..." : "Run"}
    </button>
  );

  // Shared editor options.
  const editorOptions = {
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    automaticLayout: true,
    roundedSelection: true,
    padding: { top: 12 },
  };

  return (
    <>
      <style>{`
        body { margin: 0; background: ${c.bg}; color: ${c.fg};  }
        .snippet-btn:hover { background: ${c.hover} !important; border-color: ${c.divider} !important; }
        .run-btn:hover:not(:disabled) { filter: brightness(0.9); }
        .run-btn:disabled { opacity: 0.6; cursor: default; }
      `}</style>

      {isMobile ? (
        // ── Mobile layout: stacked vertically ───────────────────────────────
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: "100svh",
            background: c.bg,
          }}
        >
          {/* Snippet strip — horizontal scroll */}
          <div
            style={{
              display: "flex",
              gap: "0.25rem",
              padding: "0.5rem",
              overflowX: "auto",
              borderBottom: `1px solid ${c.divider}`,
            }}
          >
            {snippets.map((snippet) => {
              const active = snippet.id === selectedSnippet.id;
              return (
                <button
                  key={snippet.id}
                  type="button"
                  className="snippet-btn"
                  onClick={() => handleSnippetSelect(snippet)}
                  style={{
                    appearance: "none",
                    textAlign: "left",
                    border: `1px solid ${active ? c.divider : "transparent"}`,
                    borderRadius: "6px",
                    background: active ? c.active : "transparent",
                    color: "inherit",
                    padding: "0.4rem 0.65rem",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    fontSize: "0.82rem",
                    fontWeight: active ? 500 : 400,
                  }}
                >
                  {snippet.label}
                </button>
              );
            })}
          </div>

          {/* Header */}
          <div
            style={{
              padding: "0.65rem 1rem",
              borderBottom: `1px solid ${c.divider}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: "0.82rem", color: c.subtle }}>
              {selectedSnippet.label}
            </span>
            {runButton}
          </div>

          {/* Editor — fixed height so Monaco renders correctly */}
          {editorTheme && packageTypeDefs !== null ? (
            <Editor
              height="360px"
              defaultLanguage="typescript"
              language="typescript"
              value={editorValue}
              onMount={handleEditorMount}
              onChange={(value) => setEditorValue(value ?? "")}
              theme={editorTheme}
              options={{ ...editorOptions, fontSize: 13 }}
            />
          ) : null}

          {/* Output */}
          <div
            aria-live="polite"
            style={{
              flex: 1,
              borderTop: `1px solid ${c.divider}`,
              background: c.muted,
              padding: "0.75rem 1rem",
            }}
          >
            {renderOutput()}
          </div>
        </main>
      ) : (
        // ── Desktop layout: sidebar + editor/output ──────────────────────────
        <main
          style={{
            height: "100vh",
            display: "grid",
            gridTemplateColumns: "240px 1fr",
            background: c.bg,
            overflow: "hidden",
          }}
        >
          {/* Sidebar — snippet list */}
          <aside
            style={{
              borderRight: `1px solid ${c.divider}`,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "0.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.25rem",
                overflowY: "auto",
              }}
            >
              {snippets.map((snippet) => {
                const active = snippet.id === selectedSnippet.id;
                return (
                  <button
                    key={snippet.id}
                    type="button"
                    className="snippet-btn"
                    onClick={() => handleSnippetSelect(snippet)}
                    style={{
                      appearance: "none",
                      textAlign: "left",
                      border: `1px solid ${active ? c.divider : "transparent"}`,
                      borderRadius: "6px",
                      background: active ? c.active : "transparent",
                      color: "inherit",
                      padding: "0.6rem 0.65rem",
                      cursor: "pointer",
                      display: "grid",
                      gap: "0.15rem",
                    }}
                  >
                    <span style={{ fontSize: "0.85rem", fontWeight: 500 }}>
                      {snippet.label}
                    </span>
                    <span style={{ fontSize: "0.74rem", color: c.subtle }}>
                      {snippet.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main panel — editor + output */}
          <section
            style={{
              display: "grid",
              gridTemplateRows: "auto minmax(0, 1fr) minmax(180px, 34vh)",
              overflow: "hidden",
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: "0.75rem 1rem",
                borderBottom: `1px solid ${c.divider}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "0.82rem", color: c.subtle }}>
                {selectedSnippet.label}
              </span>
              {runButton}
            </div>

            {/* Monaco editor — only rendered once both theme and typedefs are ready */}
            {editorTheme && packageTypeDefs !== null ? (
              <Editor
                height="100%"
                defaultLanguage="typescript"
                language="typescript"
                value={editorValue}
                onMount={handleEditorMount}
                onChange={(value) => setEditorValue(value ?? "")}
                theme={editorTheme}
                options={{ ...editorOptions, fontSize: 14 }}
              />
            ) : null}

            {/* Output panel */}
            <div
              aria-live="polite"
              style={{
                borderTop: `1px solid ${c.divider}`,
                background: c.muted,
                padding: "0.75rem 1rem",
                overflow: "auto",
              }}
            >
              {renderOutput()}
            </div>
          </section>
        </main>
      )}
    </>
  );
}
