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
import { formatRunLogLine } from "./lib/formatRunLogs";
import { snippets, type Snippet } from "./lib/examples";

const playgroundPackages: NpmTypeDefRequest[] = [
  {
    packageName: "freestyle",
    version: "0.1.49",
    typeDefPath: "index.d.mts",
    moduleName: "freestyle",
  },
];

export default function Home() {
  const [selectedSnippetId, setSelectedSnippetId] = useState(snippets[0].id);
  const selectedSnippet = useMemo(
    () =>
      snippets.find((snippet) => snippet.id === selectedSnippetId) ??
      snippets[0],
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

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = (isDark: boolean) => {
      setEditorTheme(isDark ? "vs-dark" : "vs");
    };

    applyTheme(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      applyTheme(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadPackageTypeDefs() {
      try {
        const typeDefs = await getNpmTypeDefsAction(playgroundPackages);

        if (isMounted) {
          setPackageTypeDefs(typeDefs);
        }
      } catch {
        if (isMounted) {
          setPackageTypeDefs([]);
        }
      }
    }

    loadPackageTypeDefs();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!monacoInstance || !packageTypeDefs?.length) {
      return;
    }

    const ts = monacoInstance.languages.typescript;

    ts.typescriptDefaults.setCompilerOptions({
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      allowNonTsExtensions: true,
      esModuleInterop: true,
    });

    const disposables = packageTypeDefs.flatMap((entry) => {
      const wrappedDefs = `declare module "${entry.moduleName}" {\n${entry.typeDefs}\n}`;
      const defsPath = `file:///node_modules/${entry.packageName}/${entry.typeDefPath}`;

      return [
        ts.typescriptDefaults.addExtraLib(wrappedDefs, defsPath),
        ts.javascriptDefaults.addExtraLib(wrappedDefs, defsPath),
      ];
    });

    return () => {
      disposables.forEach((disposable) => disposable.dispose());
    };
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

  return (
    <main className="playground">
      <section className="snippet-panel" aria-label="Snippet list">
        <div className="snippet-list">
          {snippets.map((snippet) => {
            const isActive = snippet.id === selectedSnippet.id;

            return (
              <button
                key={snippet.id}
                type="button"
                className={`snippet-item ${isActive ? "active" : ""}`}
                onClick={() => handleSnippetSelect(snippet)}
              >
                <span>{snippet.label}</span>
                <small>{snippet.description}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="editor-panel" aria-label="Code editor">
        <div className="panel-header editor-header">
          <p>{selectedSnippet.label}</p>
          <button
            type="button"
            className="run-button"
            onClick={handleRunSnippet}
            disabled={isRunning}
          >
            {isRunning ? "Running..." : "Run"}
          </button>
        </div>
        {editorTheme && packageTypeDefs !== null ? (
          <Editor
            height="100%"
            defaultLanguage="typescript"
            language="typescript"
            value={editorValue}
            onMount={handleEditorMount}
            onChange={(value: string | undefined) =>
              setEditorValue(value ?? "")
            }
            theme={editorTheme}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              roundedSelection: true,
              padding: { top: 12 },
            }}
          />
        ) : null}
        <div className="output-panel" aria-live="polite">
          {!runOutput ? (
            <p className="output-muted">Run a snippet to see output.</p>
          ) : runOutput.ok ? (
            <>
              <p className="output-label">Result</p>
              <pre>{JSON.stringify(runOutput.result ?? {}, null, 2)}</pre>
              {runOutput.logs.length > 0 ? (
                <>
                  <p className="output-label">Console</p>
                  <div className="log-list">
                    {runOutput.logs.map((log, index) => (
                      <pre key={index} className="log-line">
                        {formatRunLogLine(log)}
                      </pre>
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : (
            <p className="output-error">{runOutput.error}</p>
          )}
        </div>
      </section>
    </main>
  );
}
