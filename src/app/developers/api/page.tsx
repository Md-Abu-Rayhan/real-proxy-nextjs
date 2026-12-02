"use client";

import React, { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ArrowRight, Check, Copy, Download } from "lucide-react";

type CodeTab = "curl" | "nodejs" | "axios" | "php";
type SpecTab = "residential" | "premium" | "error";

const ENDPOINT_URL = "https://realproxy.net/api/v1/usage/check";

const CODE_EXAMPLES: Record<CodeTab, { label: string; filename: string; code: string }> = {
  curl: {
    label: "cURL",
    filename: "check-balance.sh",
    code: `curl -X POST "${ENDPOINT_URL}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{"username": "RP00001234"}'`,
  },
  nodejs: {
    label: "Node.js (fetch)",
    filename: "check-balance.mjs",
    code: `// Node.js 18+ built-in fetch (zero dependencies)
async function checkRealproxyBalance(username) {
  const response = await fetch("${ENDPOINT_URL}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ username: String(username || "").trim() }),
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || \`Request failed (\${response.status})\`);
  }

  return payload.data;
}

checkRealproxyBalance("RP00001234")
  .then((data) => {
    console.log(\`\${data.username} (\${data.type}): \${data.remaining_gb} GB [\${data.status}]\`);
  })
  .catch((err) => console.error("Balance lookup failed:", err.message));`,
  },
  axios: {
    label: "Node.js (Axios)",
    filename: "bot-command.js",
    code: `const axios = require("axios");

async function handleCheckBalanceCommand(username) {
  try {
    const { data } = await axios.post(
      "${ENDPOINT_URL}",
      { username: String(username || "").trim() },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 12000,
      }
    );

    const info = data.data;
    const planLabel =
      info.type === "premium_residential" ? "Premium Residential" : "Residential";

    return [
      \`Username: \${info.username}\`,
      \`Plan: \${planLabel}\`,
      \`Status: \${info.status}\`,
      \`Remaining: \${info.remaining_gb} GB\`,
    ].join("\\n");
  } catch (error) {
    return (
      error.response?.data?.message ||
      "Unable to fetch live balance right now. Please try again."
    );
  }
}

module.exports = { handleCheckBalanceCommand };`,
  },
  php: {
    label: "PHP (cURL)",
    filename: "check_balance.php",
    code: `<?php

function checkRealproxyBalance(string $username): array
{
    $payload = json_encode(["username" => trim($username)]);

    $ch = curl_init("${ENDPOINT_URL}");
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 12,
        CURLOPT_HTTPHEADER     => [
            "Content-Type: application/json",
            "Accept: application/json",
        ],
    ]);

    $rawResponse = curl_exec($ch);
    $httpCode    = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError   = curl_error($ch);
    curl_close($ch);

    if ($rawResponse === false) {
        return ["success" => false, "message" => "Network error: " . $curlError];
    }

    $decoded = json_decode($rawResponse, true);
    if (!is_array($decoded)) {
        return ["success" => false, "message" => "Invalid JSON response (HTTP $httpCode)"];
    }

    return $decoded;
}

$result = checkRealproxyBalance("PR123456");

if (!empty($result["success"])) {
    $data = $result["data"];
    echo "{$data['username']} | {$data['type']} | {$data['status']} | {$data['remaining_gb']} GB" . PHP_EOL;
} else {
    echo "Error: " . ($result["message"] ?? "Lookup failed") . PHP_EOL;
}`,
  },
};

const REQUEST_EXAMPLE = `{
  "username": "RP00001234"
}`;

const RESPONSE_EXAMPLES: Record<SpecTab, { label: string; status: string; ok: boolean; json: string }> = {
  residential: {
    label: "Residential (RP)",
    status: "200 OK",
    ok: true,
    json: `{
  "success": true,
  "data": {
    "username": "RP00001234",
    "type": "residential",
    "status": "active",
    "remaining_gb": 8.75
  }
}`,
  },
  premium: {
    label: "Premium (PR)",
    status: "200 OK",
    ok: true,
    json: `{
  "success": true,
  "data": {
    "username": "PR123456",
    "type": "premium_residential",
    "status": "active",
    "remaining_gb": 4.25
  }
}`,
  },
  error: {
    label: "Validation error",
    status: "400 Bad Request",
    ok: false,
    json: `{
  "success": false,
  "error": "INVALID_USERNAME",
  "message": "Username is required and must start with 'RP' (Residential) or 'PR' (Premium Residential) followed by 4-32 alphanumeric characters."
}`,
  },
};

const INITIAL_INSPECTOR_OUTPUT = `{
  "success": true,
  "data": {
    "username": "RP00001234",
    "type": "residential",
    "status": "active",
    "remaining_gb": 8.75
  }
}`;

export default function DeveloperApiDocsPage() {
  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>("nodejs");
  const [activeSpecTab, setActiveSpecTab] = useState<SpecTab>("residential");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [testUsername, setTestUsername] = useState("RP00001234");
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<number | null>(null);
  const [testLatencyMs, setTestLatencyMs] = useState<number | null>(null);
  const [testOutput, setTestOutput] = useState<string>(INITIAL_INSPECTOR_OUTPUT);
  const [isSampleOutput, setIsSampleOutput] = useState(true);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API may be blocked outside secure contexts
    }
  };

  const executeLookup = async (rawUsername: string) => {
    const trimmed = rawUsername.trim();
    setIsTesting(true);
    setIsSampleOutput(false);

    const startedAt = performance.now();
    try {
      const res = await fetch("/api/v1/usage/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ username: trimmed }),
      });

      setTestLatencyMs(Math.round(performance.now() - startedAt));
      setTestStatus(res.status);

      const raw = await res.text();
      try {
        setTestOutput(JSON.stringify(JSON.parse(raw), null, 2));
      } catch {
        setTestOutput(raw || `HTTP ${res.status}`);
      }
    } catch (err) {
      setTestLatencyMs(Math.round(performance.now() - startedAt));
      setTestStatus(0);
      setTestOutput(
        JSON.stringify(
          {
            success: false,
            error: "NETWORK_ERROR",
            message: err instanceof Error ? err.message : "Unable to reach endpoint",
          },
          null,
          2
        )
      );
    } finally {
      setIsTesting(false);
    }
  };

  const handleRunTest = (e: React.FormEvent) => {
    e.preventDefault();
    executeLookup(testUsername);
  };

  const detectedPrefix = testUsername.trim().toUpperCase();
  const detectedTypeHint = detectedPrefix.startsWith("PR")
    ? "premium_residential"
    : detectedPrefix.startsWith("RP")
    ? "residential"
    : "unknown prefix";

  const statusIsHealthy = testStatus === null ? true : testStatus >= 200 && testStatus < 300;

  return (
    <div className="api-page">
      <Navbar />

      <header className="hero-band">
        <div className="container hero-split">
          <div className="hero-copy">
            <div className="spec-line">
              <span>API v1</span>
              <span className="sep" aria-hidden="true">/</span>
              <span>Read-only</span>
              <span className="sep" aria-hidden="true">/</span>
              <span>No API key</span>
              <span className="sep" aria-hidden="true">/</span>
              <span className="tabular">30 req/min per IP</span>
            </div>

            <h1>Live GB balance check by proxy username</h1>

            <p className="hero-lead">
              A public, read-only endpoint for resellers and bots to query remaining
              Residential and Premium Residential bandwidth without sharing dashboard credentials.
            </p>

            <div className="endpoint-strip">
              <span className="keycap keycap-method">POST</span>
              <code className="endpoint-text">{ENDPOINT_URL}</code>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => copyText("endpoint", ENDPOINT_URL)}
                aria-label="Copy endpoint URL"
              >
                {copiedId === "endpoint" ? (
                  <Check size={16} strokeWidth={1.5} />
                ) : (
                  <Copy size={16} strokeWidth={1.5} />
                )}
                <span>{copiedId === "endpoint" ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="hero-actions">
              <a
                href="/RealProxy-Public-Usage-API.postman_collection.json"
                download="RealProxy-Public-Usage-API.postman_collection.json"
                className="primary-btn"
              >
                <Download size={16} strokeWidth={1.5} />
                <span>Download Postman collection</span>
              </a>
              <a href="#integration-examples" className="text-action">
                <span>View code examples</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </a>
            </div>
          </div>

          {/* Signature Product Moment: Live Endpoint Inspector */}
          <div className="inspector-shell" aria-label="Live endpoint inspector">
            <div className="inspector-topbar">
              <div className="inspector-route">
                <span className="keycap keycap-dark">POST</span>
                <span className="mono-path">/api/v1/usage/check</span>
              </div>
              <div className="inspector-meta">
                <span
                  className={`status-dot ${statusIsHealthy ? "dot-ok" : "dot-err"}`}
                  aria-hidden="true"
                />
                <span className="tabular">
                  {isSampleOutput
                    ? "Sample 200 OK"
                    : testStatus === 0
                    ? "Network error"
                    : `HTTP ${testStatus}`}
                  {testLatencyMs !== null ? ` · ${testLatencyMs} ms` : ""}
                </span>
              </div>
            </div>

            <form onSubmit={handleRunTest} className="inspector-form">
              <div className="input-label-row">
                <label htmlFor="inspector-username">Username</label>
                <span className="prefix-hint">
                  Detected: <code>{detectedTypeHint}</code>
                </span>
              </div>
              <div className="inspector-controls">
                <input
                  id="inspector-username"
                  type="text"
                  value={testUsername}
                  onChange={(e) => setTestUsername(e.target.value)}
                  placeholder="RP00001234"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
                <button type="submit" className="run-btn" disabled={isTesting}>
                  {isTesting ? "Checking" : "Send request"}
                </button>
              </div>
            </form>

            <div className="inspector-body">
              <div className="inspector-subbar">
                <span>Response body</span>
                <div className="subbar-right">
                  <span className="cache-note">Cache-Control: no-store</span>
                  <button
                    type="button"
                    className="dark-copy-btn"
                    onClick={() => copyText("inspector-json", testOutput)}
                  >
                    {copiedId === "inspector-json" ? (
                      <Check size={16} strokeWidth={1.5} />
                    ) : (
                      <Copy size={16} strokeWidth={1.5} />
                    )}
                    <span>{copiedId === "inspector-json" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
              <pre>
                <code>{testOutput}</code>
              </pre>
            </div>
          </div>
        </div>
      </header>

      <main className="docs-band">
        <div className="container reference-grid">
          {/* Left Column: Specification Reference */}
          <div className="ref-column">
            <section className="ref-card">
              <h2>Prefix detection</h2>
              <p className="card-desc">
                The backend resolves the proxy network automatically from the username prefix. Input is trimmed and prefix matching is case-insensitive.
              </p>

              <div className="table-frame">
                <table>
                  <thead>
                    <tr>
                      <th>Prefix</th>
                      <th>Product</th>
                      <th>Response type</th>
                      <th>Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <span className="keycap">RP</span>
                      </td>
                      <td>Residential</td>
                      <td>
                        <code>residential</code>
                      </td>
                      <td className="mono-cell">RP00001234</td>
                    </tr>
                    <tr>
                      <td>
                        <span className="keycap">PR</span>
                      </td>
                      <td>Premium Residential</td>
                      <td>
                        <code>premium_residential</code>
                      </td>
                      <td className="mono-cell">PR123456</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="field-note">
                Allowed format: <code>^(RP|PR)[A-Za-z0-9]&#123;4,32&#125;$</code>. Emails and special characters return <code className="tabular">400</code>.
              </p>
            </section>

            <section className="ref-card">
              <h2>Request and response</h2>
              <p className="card-desc">
                Send a JSON payload up to <span className="keycap">1 KB</span>. Only username, type, status, and remaining GB (calculated as 1,000 MB per GB) are returned.
              </p>

              <div className="block-group">
                <div className="code-panel">
                  <div className="code-panel-head">
                    <span>Request body</span>
                    <button
                      type="button"
                      className="dark-copy-btn"
                      onClick={() => copyText("req-json", REQUEST_EXAMPLE)}
                    >
                      {copiedId === "req-json" ? (
                        <Check size={16} strokeWidth={1.5} />
                      ) : (
                        <Copy size={16} strokeWidth={1.5} />
                      )}
                      <span>{copiedId === "req-json" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <pre>
                    <code>{REQUEST_EXAMPLE}</code>
                  </pre>
                </div>

                <div className="code-panel">
                  <div className="code-panel-head">
                    <div className="inline-tabs" role="tablist" aria-label="Response examples">
                      {(Object.keys(RESPONSE_EXAMPLES) as SpecTab[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={activeSpecTab === key}
                          className={`inline-tab ${activeSpecTab === key ? "active" : ""}`}
                          onClick={() => setActiveSpecTab(key)}
                        >
                          {RESPONSE_EXAMPLES[key].label}
                        </button>
                      ))}
                    </div>
                    <div className="status-chip">
                      <span
                        className={`status-dot ${RESPONSE_EXAMPLES[activeSpecTab].ok ? "dot-ok" : "dot-err"}`}
                        aria-hidden="true"
                      />
                      <span className="tabular">{RESPONSE_EXAMPLES[activeSpecTab].status}</span>
                    </div>
                  </div>
                  <pre>
                    <code>{RESPONSE_EXAMPLES[activeSpecTab].json}</code>
                  </pre>
                </div>
              </div>
            </section>

            <section className="ref-card">
              <h2>Status codes</h2>
              <div className="table-frame">
                <table>
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Error code</th>
                      <th>Meaning</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="mono-cell tabular">200</td>
                      <td className="muted-cell">—</td>
                      <td>Live remaining balance returned</td>
                    </tr>
                    <tr>
                      <td className="mono-cell tabular">400</td>
                      <td>
                        <code>INVALID_USERNAME</code>
                      </td>
                      <td>Missing or invalid prefix or non-alphanumeric input</td>
                    </tr>
                    <tr>
                      <td className="mono-cell tabular">404</td>
                      <td>
                        <code>ACCOUNT_NOT_FOUND</code>
                      </td>
                      <td>No matching proxy username exists</td>
                    </tr>
                    <tr>
                      <td className="mono-cell tabular">405</td>
                      <td className="muted-cell">—</td>
                      <td>Only POST requests are allowed</td>
                    </tr>
                    <tr>
                      <td className="mono-cell tabular">429</td>
                      <td>
                        <code>RATE_LIMIT_EXCEEDED</code>
                      </td>
                      <td>Over 30 requests/min per IP; see Retry-After header</td>
                    </tr>
                    <tr>
                      <td className="mono-cell tabular">503 / 504</td>
                      <td>
                        <code>UPSTREAM_UNAVAILABLE</code>
                      </td>
                      <td>Upstream provider unreachable or timed out</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="ref-card">
              <h2>Read-only guarantees</h2>
              <ul className="guarantee-list">
                <li>
                  <span className="status-dot dot-ok" aria-hidden="true" />
                  <div>
                    <strong>Live upstream reads</strong>
                    <span>Queries upstream bandwidth directly with Cache-Control: no-store and no stale fallback.</span>
                  </div>
                </li>
                <li>
                  <span className="status-dot dot-ok" aria-hidden="true" />
                  <div>
                    <strong>Zero database or proxy mutations</strong>
                    <span>Cannot create, delete, renew, change locations, or alter wallet balances.</span>
                  </div>
                </li>
                <li>
                  <span className="status-dot dot-ok" aria-hidden="true" />
                  <div>
                    <strong>No credentials or personal data</strong>
                    <span>Omits passwords, proxy keys, emails, total GB, used GB, and usage percentage.</span>
                  </div>
                </li>
              </ul>
            </section>
          </div>

          {/* Right Column: Sticky Integration Workbench */}
          <div className="workbench-column" id="integration-examples">
            <section className="workbench-card">
              <div className="workbench-header">
                <div>
                  <h2>Integration examples</h2>
                  <p className="workbench-sub">Copy-paste snippets for reseller bots and servers</p>
                </div>
              </div>

              <div className="code-tabs" role="tablist" aria-label="Language examples">
                {(Object.keys(CODE_EXAMPLES) as CodeTab[]).map((tabKey) => (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={activeCodeTab === tabKey}
                    className={`code-tab ${activeCodeTab === tabKey ? "active" : ""}`}
                    onClick={() => setActiveCodeTab(tabKey)}
                  >
                    {CODE_EXAMPLES[tabKey].label}
                  </button>
                ))}
              </div>

              <div className="code-panel">
                <div className="code-panel-head">
                  <span className="filename">{CODE_EXAMPLES[activeCodeTab].filename}</span>
                  <button
                    type="button"
                    className="dark-copy-btn"
                    onClick={() =>
                      copyText(`code-${activeCodeTab}`, CODE_EXAMPLES[activeCodeTab].code)
                    }
                  >
                    {copiedId === `code-${activeCodeTab}` ? (
                      <Check size={16} strokeWidth={1.5} />
                    ) : (
                      <Copy size={16} strokeWidth={1.5} />
                    )}
                    <span>{copiedId === `code-${activeCodeTab}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="workbench-pre">
                  <code>{CODE_EXAMPLES[activeCodeTab].code}</code>
                </pre>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />

      <style jsx>{`
        .api-page {
          min-height: 100vh;
          background-color: #f5f7fa;
          color: #111827;
          display: flex;
          flex-direction: column;
        }

        .tabular {
          font-variant-numeric: tabular-nums;
        }

        /* Hero band */
        .hero-band {
          background-color: #ffffff;
          border-bottom: 1px solid rgba(17, 24, 39, 0.08);
          padding: 48px 0 56px;
        }

        .hero-split {
          display: grid;
          grid-template-columns: 1fr 1.05fr;
          gap: 40px;
          align-items: center;
          animation: heroEnter 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes heroEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-split {
            animation: none;
          }
        }

        .spec-line {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #6b7487;
          margin-bottom: 16px;
        }

        .sep {
          color: rgba(17, 24, 39, 0.24);
        }

        .hero-copy h1 {
          font-size: clamp(32px, 3.4vw, 44px);
          line-height: 1.12;
          font-weight: 500;
          letter-spacing: -0.025em;
          color: #111827;
          margin-bottom: 16px;
        }

        .hero-lead {
          font-size: 15px;
          line-height: 1.65;
          color: #4b5565;
          max-width: 520px;
          margin-bottom: 24px;
        }

        .endpoint-strip {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 8px 8px 12px;
          background-color: #f5f7fa;
          border: 1px solid rgba(17, 24, 39, 0.08);
          border-radius: 10px;
          margin-bottom: 24px;
          max-width: 540px;
        }

        .endpoint-text {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          color: #111827;
          background: transparent;
          padding: 0;
        }

        .keycap {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          font-weight: 500;
          line-height: 1;
          padding: 4px 8px;
          border-radius: 6px;
          background-color: #eceff4;
          color: #111827;
          border: 1px solid rgba(17, 24, 39, 0.08);
        }

        .keycap-method {
          background-color: #111827;
          color: #ffffff;
          border-color: transparent;
        }

        .keycap-dark {
          background-color: #1a1e28;
          color: #eef0f5;
          border-color: rgba(238, 240, 245, 0.12);
        }

        .ghost-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 32px;
          padding: 0 12px;
          border-radius: 6px;
          background-color: #ffffff;
          border: 1px solid rgba(17, 24, 39, 0.1);
          color: #4b5565;
          font-size: 13px;
          font-weight: 500;
          transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ghost-btn:hover {
          color: #111827;
          border-color: rgba(17, 24, 39, 0.2);
        }

        .hero-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 20px;
        }

        .primary-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 44px;
          padding: 0 20px;
          border-radius: 8px;
          background-color: #0066cc;
          color: #ffffff;
          font-size: 14px;
          font-weight: 500;
          transition: background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .primary-btn:hover {
          background-color: #0055ad;
        }

        .primary-btn:active {
          transform: scale(0.98);
        }

        .text-action {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #4b5565;
          padding: 8px 4px;
          transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .text-action:hover {
          color: #111827;
        }

        /* Focus visibility */
        .api-page button:focus-visible,
        .api-page a:focus-visible,
        .api-page input:focus-visible {
          outline: 2px solid #0066cc;
          outline-offset: 2px;
        }

        /* Live Endpoint Inspector (Dark Ink surface) */
        .inspector-shell {
          background-color: #11141c;
          border: 1px solid rgba(238, 240, 245, 0.1);
          border-radius: 16px;
          padding: 16px;
          color: #eef0f5;
          box-shadow: 0 8px 24px rgba(17, 24, 39, 0.08);
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }

        .inspector-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 4px 4px 8px;
          border-bottom: 1px solid rgba(238, 240, 245, 0.08);
        }

        .inspector-route {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .mono-path {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          color: #eef0f5;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .inspector-meta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #a3a9b8;
          white-space: nowrap;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          flex-shrink: 0;
        }

        .dot-ok {
          background-color: #4cc38a;
        }

        .dot-err {
          background-color: #e5484d;
        }

        .inspector-form {
          background-color: #1a1e28;
          border: 1px solid rgba(238, 240, 245, 0.08);
          border-radius: 8px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .input-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .input-label-row label {
          font-size: 12px;
          font-weight: 500;
          color: #a3a9b8;
        }

        .prefix-hint {
          font-size: 12px;
          color: #7a8296;
        }

        .prefix-hint code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #eef0f5;
          background: transparent;
          padding: 0;
        }

        .inspector-controls {
          display: flex;
          gap: 8px;
        }

        .inspector-controls input {
          flex: 1;
          min-width: 0;
          height: 40px;
          padding: 0 12px;
          border-radius: 8px;
          background-color: #11141c;
          border: 1px solid rgba(238, 240, 245, 0.12);
          color: #eef0f5;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          transition: border-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .inspector-controls input::placeholder {
          color: #7a8296;
        }

        .inspector-controls input:focus {
          outline: none;
          border-color: #0086ff;
        }

        .run-btn {
          height: 40px;
          padding: 0 16px;
          border-radius: 8px;
          background-color: #eef0f5;
          color: #11141c;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
          transition: background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            transform 140ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .run-btn:hover:not(:disabled) {
          background-color: #ffffff;
        }

        .run-btn:active:not(:disabled) {
          transform: scale(0.98);
        }

        .run-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .inspector-body {
          background-color: #0b0d14;
          border: 1px solid rgba(238, 240, 245, 0.08);
          border-radius: 8px;
          overflow: hidden;
        }

        .inspector-subbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 8px 12px;
          border-bottom: 1px solid rgba(238, 240, 245, 0.08);
          font-size: 12px;
          color: #a3a9b8;
        }

        .subbar-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .cache-note {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #7a8296;
        }

        .inspector-body pre {
          margin: 0;
          padding: 16px;
          overflow-x: auto;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          line-height: 1.55;
          color: #eef0f5;
        }

        .inspector-body pre code {
          background: transparent;
          color: inherit;
          padding: 0;
        }

        /* Main Reference & Workbench Band */
        .docs-band {
          padding: 48px 0 80px;
          flex: 1;
        }

        .reference-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 32px;
          align-items: start;
        }

        .ref-column,
        .workbench-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-width: 0;
        }

        .workbench-column {
          position: sticky;
          top: 108px;
        }

        .ref-card,
        .workbench-card {
          background-color: #ffffff;
          border: 1px solid rgba(17, 24, 39, 0.08);
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        }

        .ref-card h2,
        .workbench-card h2 {
          font-size: 20px;
          line-height: 1.3;
          font-weight: 500;
          color: #111827;
          margin-bottom: 8px;
        }

        .card-desc,
        .workbench-sub {
          font-size: 14px;
          line-height: 1.6;
          color: #4b5565;
          margin-bottom: 16px;
        }

        .ref-card code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          background-color: #eceff4;
          color: #111827;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .field-note {
          margin-top: 12px;
          font-size: 13px;
          color: #6b7487;
        }

        /* Tables */
        .table-frame {
          border: 1px solid rgba(17, 24, 39, 0.08);
          border-radius: 8px;
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          text-align: left;
        }

        th,
        td {
          padding: 12px 12px;
          border-bottom: 1px solid rgba(17, 24, 39, 0.08);
          vertical-align: middle;
        }

        th {
          background-color: #eceff4;
          color: #4b5565;
          font-size: 12px;
          font-weight: 500;
        }

        tbody tr {
          transition: background-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        tbody tr:hover {
          background-color: #f5f7fa;
        }

        tbody tr:last-child td {
          border-bottom: none;
        }

        .mono-cell {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          color: #111827;
        }

        .muted-cell {
          color: #6b7487;
        }

        /* Code Panels */
        .block-group {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .code-panel {
          background-color: #11141c;
          border: 1px solid rgba(238, 240, 245, 0.08);
          border-radius: 8px;
          overflow: hidden;
        }

        .code-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 8px 12px;
          background-color: #1a1e28;
          border-bottom: 1px solid rgba(238, 240, 245, 0.08);
          font-size: 12px;
          color: #a3a9b8;
        }

        .filename {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #a3a9b8;
        }

        .dark-copy-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 28px;
          padding: 0 8px;
          border-radius: 4px;
          background-color: transparent;
          color: #a3a9b8;
          font-size: 12px;
          font-weight: 500;
          transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            background-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .dark-copy-btn:hover {
          color: #eef0f5;
          background-color: rgba(238, 240, 245, 0.08);
        }

        .code-panel pre {
          margin: 0;
          padding: 16px;
          overflow-x: auto;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          line-height: 1.55;
          color: #eef0f5;
        }

        .code-panel pre code {
          background: transparent;
          color: inherit;
          padding: 0;
        }

        .workbench-pre {
          min-height: 360px;
        }

        .inline-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
        }

        .inline-tab {
          height: 28px;
          padding: 0 8px;
          border-radius: 4px;
          background: transparent;
          color: #a3a9b8;
          font-size: 12px;
          font-weight: 500;
          transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            background-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .inline-tab:hover {
          color: #eef0f5;
        }

        .inline-tab.active {
          background-color: #262c3a;
          color: #eef0f5;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }

        .status-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 12px;
          color: #a3a9b8;
          white-space: nowrap;
        }

        /* Code Language Tabs */
        .code-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          padding: 4px;
          background-color: #eceff4;
          border-radius: 10px;
          margin-bottom: 16px;
        }

        .code-tab {
          flex: 1;
          min-width: 100px;
          height: 32px;
          padding: 0 12px;
          border-radius: 6px;
          background: transparent;
          color: #4b5565;
          font-size: 13px;
          font-weight: 500;
          white-space: nowrap;
          transition: color 140ms cubic-bezier(0.22, 1, 0.36, 1),
            background-color 140ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .code-tab:hover {
          color: #111827;
        }

        .code-tab.active {
          background-color: #ffffff;
          color: #111827;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
        }

        /* Guarantee List */
        .guarantee-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .guarantee-list li {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }

        .guarantee-list .status-dot {
          margin-top: 8px;
          background-color: #16a34a;
        }

        .guarantee-list strong {
          display: block;
          font-size: 14px;
          font-weight: 500;
          color: #111827;
          margin-bottom: 4px;
        }

        .guarantee-list span {
          display: block;
          font-size: 13px;
          line-height: 1.5;
          color: #4b5565;
        }

        @media (max-width: 1024px) {
          .hero-split,
          .reference-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }

          .workbench-column {
            position: static;
          }

          .workbench-pre {
            min-height: 0;
          }
        }

        @media (max-width: 640px) {
          .hero-band {
            padding: 32px 0 40px;
          }

          .docs-band {
            padding: 32px 0 56px;
          }

          .inspector-controls {
            flex-direction: column;
          }

          .cache-note {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
