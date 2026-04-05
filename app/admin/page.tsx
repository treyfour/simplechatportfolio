"use client";

import { useState } from "react";

interface ChatLog {
  id: number;
  session_id: string;
  question: string;
  retrieved_chunks: string;
  response: string;
  created_at: string;
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [logs, setLogs] = useState<ChatLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchLogs() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/logs", {
        headers: { "x-admin-password": password },
      });
      if (!res.ok) {
        setError("Invalid password");
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      setLogs(data.logs);
      setAuthenticated(true);
    } catch {
      setError("Failed to fetch logs");
    } finally {
      setLoading(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="w-full max-w-md mx-auto px-6 py-32">
        <h1 className="text-xl font-semibold text-foreground mb-6">
          Admin — Chat Logs
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchLogs();
          }}
          className="flex gap-2"
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-tertiary focus:outline-none focus:ring-1 focus:ring-foreground/20"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-foreground px-4 py-2 text-sm text-background transition-opacity hover:opacity-80 disabled:opacity-40"
          >
            {loading ? "..." : "Login"}
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-6 py-16">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold text-foreground">
          Chat Logs ({logs.length})
        </h1>
        <button
          onClick={fetchLogs}
          className="text-sm text-secondary hover:text-foreground transition-colors"
        >
          Refresh
        </button>
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-tertiary">No chat logs yet.</p>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-lg border border-border p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-tertiary font-mono">
                  {new Date(log.created_at).toLocaleString()}
                </span>
                <span className="text-xs text-tertiary font-mono">
                  session: {log.session_id.slice(0, 8)}...
                </span>
              </div>

              <div>
                <div className="text-xs font-medium text-foreground mb-1">
                  Question
                </div>
                <p className="text-sm text-secondary">{log.question}</p>
              </div>

              <div>
                <div className="text-xs font-medium text-foreground mb-1">
                  Response
                </div>
                <p className="text-sm text-secondary">{log.response}</p>
              </div>

              <details className="text-xs">
                <summary className="text-tertiary cursor-pointer hover:text-secondary">
                  Retrieved chunks
                </summary>
                <pre className="mt-2 text-tertiary overflow-x-auto whitespace-pre-wrap font-mono text-xs bg-surface rounded p-2">
                  {log.retrieved_chunks
                    ? JSON.stringify(
                        JSON.parse(log.retrieved_chunks),
                        null,
                        2
                      )
                    : "None"}
                </pre>
              </details>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
