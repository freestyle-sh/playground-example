"use client";

import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";

type Snippet = {
  id: string;
  label: string;
  description: string;
  code: string;
};

const snippets: Snippet[] = [
  {
    id: "array-map",
    label: "Typed array map",
    description: "Transform typed numeric values",
    code: `const prices: number[] = [5, 12, 20, 8];

const withTax: number[] = prices.map((price: number) => Math.round(price * 1.08 * 100) / 100);

console.log("With tax:", withTax);`,
  },
  {
    id: "object-destructure",
    label: "Typed destructuring",
    description: "Pull nested values with interfaces",
    code: `type User = {
  id: number;
  profile: {
    name: string;
    city: string;
  };
};

const user: User = {
  id: 42,
  profile: {
    name: "Mina",
    city: "Berlin",
  },
};

const {
  profile: { name, city },
} = user;

console.log(name + " lives in " + city);`,
  },
  {
    id: "async-await",
    label: "Typed async/await",
    description: "Use typed promise responses",
    code: `function fakeFetch() {
  return new Promise<{ status: string; data: number[] }>((resolve) => {
    setTimeout(() => resolve({ status: "ok", data: [1, 2, 3] }), 600);
  });
}

async function loadData(): Promise<void> {
  try {
    const result: { status: string; data: number[] } = await fakeFetch();
    console.log(result);
  } catch (error) {
    console.error("Request failed", error);
  }
}

loadData();`,
  },
  {
    id: "reduce-summary",
    label: "Typed reduce summary",
    description: "Aggregate typed objects safely",
    code: `type Order = { id: number; total: number };

const orders: Order[] = [
  { id: 1, total: 18 },
  { id: 2, total: 31 },
  { id: 3, total: 12 },
];

type Summary = { count: number; total: number };

const summary: Summary = orders.reduce(
  (acc: Summary, order: Order) => {
    acc.count += 1;
    acc.total += order.total;
    return acc;
  },
  { count: 0, total: 0 },
);

console.log(summary);`,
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

  function handleSnippetSelect(snippet: Snippet) {
    setSelectedSnippetId(snippet.id);
    setEditorValue(snippet.code);
  }

  return (
    <main className="playground">
      <section className="snippet-panel" aria-label="Snippet list">
        <div className="panel-header">
          <h1>TypeScript Playground</h1>
          <p>Select a snippet and tweak it in the editor.</p>
        </div>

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
        </div>
        {editorTheme ? (
          <Editor
            height="100%"
            defaultLanguage="typescript"
            language="typescript"
            value={editorValue}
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
      </section>
    </main>
  );
}
