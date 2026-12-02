"use client";

import React, { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  Check,
  Copy,
  Download,
  Lock,
  Play,
  Server,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";

type CodeTab = "curl" | "nodejs" | "axios" | "php";

const ENDPOINT_URL = "https://realproxy.net/api/v1/usage/check";

const CODE_EXAMPLES: Record<CodeTab, { label: string; language: string; code: string }> = {
  curl: {
    label: "cURL",
    language: "bash",
    code: `curl -X POST "${ENDPOINT_URL}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{"username": "RP00001234"}'`,
  },
  nodejs: {
    label: "Node.js (fetch)",
    language: "javascript",
    code: `// Node.js 18+ built-in fetch (no extra packages needed)
async function checkRealproxyBalance(username) {
  const response = await fetch("${ENDPOINT_URL}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ username: username.trim() }),
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || \`Request failed (\${response.status})\`);
  }

  return payload.data;
  // Example return:
  // { username: "RP00001234", type: "residential", status: "active", remaining_gb: 8.75 }
}

// Usage inside a reseller bot command:
checkRealproxyBalance("RP00001234")
  .then((data) => {
    console.log(\`Username: \${data.username}\`);
    console.log(\`Type: \${data.type}\`);
    console.log(\`Status: \${data.status}\`);
    console.log(\`Remaining: \${data.remaining_gb} GB\`);
  })
  .catch((err) => console.error("Balance check error:", err.message));`,
  },
  axios: {
    label: "Node.js (Axios Bot)",
    language: "javascript",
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
    const typeLabel =
      info.type === "premium_residential" ? "Premium Residential" : "Residential";

    return [
      \`Proxy Username: \${info.username}\`,
      \`Plan Type: \${typeLabel}\`,
      \`Status: \${info.status.toUpperCase()}\`,
      \`Remaining Balance: \${info.remaining_gb} GB\`,
    ].join("\\n");
  } catch (error) {
    const apiMessage = error.response?.data?.message;
    return apiMessage || "Unable to fetch live balance right now. Please try again.";
  }
}

module.exports = { handleCheckBalanceCommand };`,
  },
  php: {
    label: "PHP (cURL)",
    language: "php",
    code: `<?php

function checkRealproxyBalance(string $username): array
{
    $url = "${ENDPOINT_URL}";
    $payload = json_encode(["username" => trim($username)]);

    $ch = curl_init($url);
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

// Example usage:
$result = checkRealproxyBalance("PR123456");

if (!empty($result["success"])) {
    $data = $result["data"];
    echo "Username: " . $data["username"] . PHP_EOL;
    echo "Type: " . $data["type"] . PHP_EOL;
    echo "Status: " . $data["status"] . PHP_EOL;
    echo "Remaining: " . $data["remaining_gb"] . " GB" . PHP_EOL;
} else {
    echo "Error: " . ($result["message"] ?? "Lookup failed") . PHP_EOL;
}`,
  },
};

const REQUEST_EXAMPLE = `{
  "username": "RP00001234"
}`;

const RESIDENTIAL_RESPONSE = `{
  "success": true,
  "data": {
    "username": "RP00001234",
    "type": "residential",
    "status": "active",
    "remaining_gb": 8.75
  }
}`;

const PREMIUM_RESPONSE = `{
  "success": true,
  "data": {
    "username": "PR123456",
    "type": "premium_residential",
    "status": "active",
    "remaining_gb": 4.25
  }
}`;

const ERROR_RESPONSE = `{
  "success": false,
  "error": "INVALID_USERNAME",
  "message": "Username is required and must start with 'RP' (Residential) or 'PR' (Premium Residential) followed by 4-32 alphanumeric characters."
}`;

export default function DeveloperApiDocsPage() {
  const [activeTab, setActiveTab] = useState<CodeTab>("nodejs");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [testUsername, setTestUsername] = useState("RP00001234");
  const [isTesting, setIsTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<number | null>(null);
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  };

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTesting(true);
    setTestStatus(null);
    setTestOutput(null);

    try {
      const res = await fetch("/api/v1/usage/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ username: testUsername.trim() }),
      });

      setTestStatus(res.status);
      const raw = await res.text();
      try {
        setTestOutput(JSON.stringify(JSON.parse(raw), null, 2));
      } catch {
        setTestOutput(raw || `HTTP ${res.status}`);
      }
    } catch (err) {
      setTestStatus(0);
      setTestOutput(
        JSON.stringify(
          {
            success: false,
            error: "NETWORK_ERROR",
            message: err instanceof Error ? err.message : "Failed to reach API endpoint.",
          },
          null,
          2
        )
      );
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="docs-page">
      <Navbar />

      <header className="docs-hero">
        <div className="container">
          <div className="hero-badges">
            <span className="pill pill-blue">
              <Zap size={14} /> Public REST API v1
            </span>
            <span className="pill pill-green">
              <Lock size={14} /> Read-Only &amp; Live Data
            </span>
          </div>
          <h1>Realproxy Public GB Balance Checker API</h1>
          <p className="hero-subtitle">
            Let your customers or reseller bots check live remaining proxy GB balance using only
            their Realproxy username—no website login, no API key, and zero sensitive credentials exposed.
          </p>

          <div className="endpoint-bar">
            <span className="method-badge">POST</span>
            <code className="endpoint-url">{ENDPOINT_URL}</code>
            <div className="endpoint-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => copyText("endpoint", ENDPOINT_URL)}
                aria-label="Copy endpoint URL"
              >
                {copiedId === "endpoint" ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedId === "endpoint" ? "Copied" : "Copy URL"}</span>
              </button>
              <a
                href="/RealProxy-Public-Usage-API.postman_collection.json"
                download="RealProxy-Public-Usage-API.postman_collection.json"
                className="download-btn"
              >
                <Download size={16} />
                <span>Postman Collection</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="docs-main">
        <div className="container docs-grid">
          {/* Left Column: Specification */}
          <div className="docs-column">
            <section className="doc-card">
              <h2>1. Overview &amp; Auto-Detection</h2>
              <p>
                Submit a single JSON payload containing the customer&apos;s proxy username. The backend
                automatically identifies the proxy network from the username prefix and fetches live
                remaining bandwidth directly from the upstream provider.
              </p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Prefix</th>
                      <th>Proxy Product</th>
                      <th>Response <code>type</code></th>
                      <th>Example Username</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>RP</code></td>
                      <td>Residential</td>
                      <td><code>residential</code></td>
                      <td><code>RP00001234</code></td>
                    </tr>
                    <tr>
                      <td><code>PR</code></td>
                      <td>Premium Residential</td>
                      <td><code>premium_residential</code></td>
                      <td><code>PR123456</code></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="info-callout">
                <Server size={18} />
                <div>
                  <strong>Live Data Guarantee:</strong> Every request queries live upstream usage
                  with <code>Cache-Control: no-store</code>. Stale or cached balances are never returned.
                </div>
              </div>
            </section>

            <section className="doc-card">
              <h2>2. Request Format</h2>
              <p>
                Send a <code>POST</code> request with <code>Content-Type: application/json</code>.
                Maximum body size is 1 KB.
              </p>
              <div className="code-box">
                <div className="code-header">
                  <span>JSON Request Body</span>
                  <button
                    type="button"
                    className="copy-mini"
                    onClick={() => copyText("req", REQUEST_EXAMPLE)}
                  >
                    {copiedId === "req" ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId === "req" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre><code>{REQUEST_EXAMPLE}</code></pre>
              </div>
            </section>

            <section className="doc-card">
              <h2>3. Response Format</h2>
              <p>
                Returns only <code>username</code>, <code>type</code>, <code>status</code>, and{" "}
                <code>remaining_gb</code>. Total GB, used GB, percentage, proxy passwords, and
                personal user information are strictly omitted.
              </p>

              <div className="response-stack">
                <div className="code-box">
                  <div className="code-header">
                    <span>200 OK — Residential (RP Prefix)</span>
                    <button
                      type="button"
                      className="copy-mini"
                      onClick={() => copyText("res-rp", RESIDENTIAL_RESPONSE)}
                    >
                      {copiedId === "res-rp" ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedId === "res-rp" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <pre><code>{RESIDENTIAL_RESPONSE}</code></pre>
                </div>

                <div className="code-box">
                  <div className="code-header">
                    <span>200 OK — Premium Residential (PR Prefix)</span>
                    <button
                      type="button"
                      className="copy-mini"
                      onClick={() => copyText("res-pr", PREMIUM_RESPONSE)}
                    >
                      {copiedId === "res-pr" ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedId === "res-pr" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <pre><code>{PREMIUM_RESPONSE}</code></pre>
                </div>

                <div className="code-box">
                  <div className="code-header">
                    <span>400 Bad Request — Validation Error</span>
                  </div>
                  <pre><code>{ERROR_RESPONSE}</code></pre>
                </div>
              </div>

              <div className="table-wrap" style={{ marginTop: "20px" }}>
                <table>
                  <thead>
                    <tr>
                      <th>HTTP Status</th>
                      <th>Error Code</th>
                      <th>Meaning</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><code>200</code></td>
                      <td>—</td>
                      <td>Live balance returned successfully.</td>
                    </tr>
                    <tr>
                      <td><code>400</code></td>
                      <td><code>INVALID_USERNAME</code></td>
                      <td>Missing or invalid format (must start with <code>RP</code> or <code>PR</code>).</td>
                    </tr>
                    <tr>
                      <td><code>404</code></td>
                      <td><code>ACCOUNT_NOT_FOUND</code></td>
                      <td>No matching proxy account exists.</td>
                    </tr>
                    <tr>
                      <td><code>405</code></td>
                      <td>—</td>
                      <td>Non-POST HTTP methods are rejected.</td>
                    </tr>
                    <tr>
                      <td><code>429</code></td>
                      <td><code>RATE_LIMIT_EXCEEDED</code></td>
                      <td>Exceeded 30 requests/minute per IP. Check <code>Retry-After</code> header.</td>
                    </tr>
                    <tr>
                      <td><code>503</code> / <code>504</code></td>
                      <td><code>UPSTREAM_UNAVAILABLE</code></td>
                      <td>Upstream provider temporarily unreachable or timed out.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="doc-card">
              <h2>4. Security &amp; Read-Only Guarantees</h2>
              <ul className="security-list">
                <li>
                  <ShieldCheck size={18} />
                  <span><strong>Strictly Read-Only:</strong> Accepts only <code>POST</code> lookups; executes zero database writes and zero upstream proxy mutations.</span>
                </li>
                <li>
                  <ShieldCheck size={18} />
                  <span><strong>No Sensitive Data:</strong> Proxy passwords, proxy keys, emails, and user IDs are never returned.</span>
                </li>
                <li>
                  <ShieldCheck size={18} />
                  <span><strong>Abuse Protection:</strong> Strict alphanumeric validation (<code>^(RP|PR)[A-Za-z0-9]&#123;4,32&#125;$</code>), 1 KB payload cap, and 30 req/min IP rate limiting.</span>
                </li>
              </ul>
            </section>
          </div>

          {/* Right Column: Live Tester & Integration Code */}
          <div className="docs-column">
            <section className="doc-card tester-card">
              <div className="card-title-row">
                <Terminal size={20} color="#0086ff" />
                <h2>Live API Tester</h2>
              </div>
              <p>Test the live endpoint directly from your browser with any <code>RP</code> or <code>PR</code> username.</p>

              <form onSubmit={handleRunTest} className="tester-form">
                <label htmlFor="username-input">Proxy Username</label>
                <div className="tester-input-row">
                  <input
                    id="username-input"
                    type="text"
                    value={testUsername}
                    onChange={(e) => setTestUsername(e.target.value)}
                    placeholder="e.g. RP00001234 or PR123456"
                    autoComplete="off"
                    required
                  />
                  <button type="submit" className="run-btn" disabled={isTesting}>
                    <Play size={15} />
                    <span>{isTesting ? "Checking..." : "Check Balance"}</span>
                  </button>
                </div>
              </form>

              {testOutput !== null && (
                <div className="code-box" style={{ marginTop: "16px" }}>
                  <div className="code-header">
                    <span>
                      Response{" "}
                      {testStatus !== null && testStatus > 0 ? `(HTTP ${testStatus})` : ""}
                    </span>
                    <button
                      type="button"
                      className="copy-mini"
                      onClick={() => copyText("live-res", testOutput)}
                    >
                      {copiedId === "live-res" ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedId === "live-res" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <pre><code>{testOutput}</code></pre>
                </div>
              )}
            </section>

            <section className="doc-card">
              <h2>5. Integration Examples</h2>
              <p>Ready-to-use snippets for reseller Telegram/Discord bots and PHP dashboards.</p>

              <div className="tab-strip" role="tablist" aria-label="Code examples">
                {(Object.keys(CODE_EXAMPLES) as CodeTab[]).map((tabKey) => (
                  <button
                    key={tabKey}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tabKey}
                    className={`tab-btn ${activeTab === tabKey ? "active" : ""}`}
                    onClick={() => setActiveTab(tabKey)}
                  >
                    {CODE_EXAMPLES[tabKey].label}
                  </button>
                ))}
              </div>

              <div className="code-box">
                <div className="code-header">
                  <span>{CODE_EXAMPLES[activeTab].label}</span>
                  <button
                    type="button"
                    className="copy-mini"
                    onClick={() => copyText(`code-${activeTab}`, CODE_EXAMPLES[activeTab].code)}
                  >
                    {copiedId === `code-${activeTab}` ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId === `code-${activeTab}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre><code>{CODE_EXAMPLES[activeTab].code}</code></pre>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />

      <style jsx>{`
        .docs-page {
          min-height: 100vh;
          background: #f8fafc;
          display: flex;
          flex-direction: column;
        }
        .docs-hero {
          background: linear-gradient(135deg, #0b1f3f 0%, #163561 60%, #0f4c81 100%);
          color: #ffffff;
          padding: 56px 0 48px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }
        .hero-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 16px;
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 999px;
        }
        .pill-blue {
          background: rgba(0, 134, 255, 0.2);
          color: #7cc4ff;
          border: 1px solid rgba(124, 196, 255, 0.35);
        }
        .pill-green {
          background: rgba(16, 185, 129, 0.18);
          color: #6ee7b7;
          border: 1px solid rgba(110, 231, 183, 0.35);
        }
        .docs-hero h1 {
          color: #ffffff;
          font-size: clamp(26px, 3.2vw, 38px);
          line-height: 1.25;
          margin-bottom: 12px;
        }
        .hero-subtitle {
          color: #cbd5e1;
          max-width: 760px;
          font-size: 15px;
          margin-bottom: 28px;
        }
        .endpoint-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          background: rgba(2, 8, 23, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 12px;
          padding: 12px 16px;
        }
        .method-badge {
          background: #10b981;
          color: #022c22;
          font-weight: 700;
          font-size: 12px;
          padding: 5px 10px;
          border-radius: 6px;
          letter-spacing: 0.04em;
        }
        .endpoint-url {
          color: #f8fafc;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 14px;
          flex: 1;
          min-width: 220px;
          word-break: break-all;
        }
        .endpoint-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .icon-btn,
        .download-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 600;
          padding: 8px 14px;
          border-radius: 8px;
        }
        .icon-btn {
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
        }
        .icon-btn:hover {
          background: rgba(255, 255, 255, 0.22);
        }
        .download-btn {
          background: #0086ff;
          color: #ffffff;
        }
        .download-btn:hover {
          background: #0073db;
        }

        .docs-main {
          padding: 40px 0 72px;
          flex: 1;
        }
        .docs-grid {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: 28px;
          align-items: start;
        }
        .docs-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-width: 0;
        }
        .doc-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          padding: 24px;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
        }
        .doc-card h2 {
          font-size: 19px;
          margin-bottom: 10px;
          color: #163561;
        }
        .doc-card p {
          font-size: 14px;
          color: #475569;
          margin-bottom: 16px;
        }
        .card-title-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }
        .card-title-row h2 {
          margin-bottom: 0;
        }
        code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          background: #f1f5f9;
          color: #0f172a;
          padding: 2px 6px;
          border-radius: 5px;
        }
        .table-wrap {
          overflow-x: auto;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
          text-align: left;
        }
        th,
        td {
          padding: 10px 14px;
          border-bottom: 1px solid #e2e8f0;
        }
        th {
          background: #f8fafc;
          color: #1e293b;
          font-weight: 600;
        }
        tbody tr:last-child td {
          border-bottom: none;
        }
        .info-callout {
          margin-top: 16px;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 12px 14px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          border-radius: 10px;
          color: #1e3a8a;
          font-size: 13.5px;
        }
        .response-stack {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .code-box {
          background: #0f172a;
          border-radius: 10px;
          overflow: hidden;
          border: 1px solid #1e293b;
        }
        .code-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 9px 14px;
          background: #1e293b;
          color: #cbd5e1;
          font-size: 12.5px;
          font-weight: 600;
        }
        .copy-mini {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: rgba(255, 255, 255, 0.08);
          color: #e2e8f0;
          font-size: 12px;
          padding: 4px 10px;
          border-radius: 6px;
        }
        .copy-mini:hover {
          background: rgba(255, 255, 255, 0.16);
        }
        pre {
          margin: 0;
          padding: 14px 16px;
          overflow-x: auto;
          line-height: 1.55;
        }
        pre code {
          background: transparent;
          color: #e2e8f0;
          padding: 0;
          font-size: 12.8px;
        }
        .security-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .security-list li {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 14px;
          color: #334155;
        }
        .security-list li :global(svg) {
          color: #10b981;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .tester-form label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 6px;
        }
        .tester-input-row {
          display: flex;
          gap: 10px;
        }
        .tester-input-row input {
          flex: 1;
          min-width: 0;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 12px;
          font-size: 14px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          color: #0f172a;
        }
        .tester-input-row input:focus {
          outline: 2px solid rgba(0, 134, 255, 0.25);
          border-color: #0086ff;
        }
        .run-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #0086ff;
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 600;
          padding: 10px 16px;
          border-radius: 8px;
          white-space: nowrap;
        }
        .run-btn:hover:not(:disabled) {
          background: #0073db;
        }
        .run-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .tab-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 14px;
        }
        .tab-btn {
          padding: 7px 12px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          background: #f1f5f9;
          color: #475569;
        }
        .tab-btn.active {
          background: #163561;
          color: #ffffff;
        }

        @media (max-width: 1024px) {
          .docs-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 560px) {
          .tester-input-row {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}
