import { useState } from 'react'
import { motion } from 'framer-motion'
import PipelineBackdrop from './PipelineBackdrop'
import { API_BASE_URL } from '../data/stacks'

interface ApiPageProps {
  onBackToAnalyzer: () => void
}

type EndpointKey = 'analyze' | 'generate' | 'stacks' | 'health'
type SnippetLang = 'curl' | 'fetch' | 'python'

const ENDPOINT_DEFS: Record<
  EndpointKey,
  {
    method: 'GET' | 'POST'
    path: string
    summary: string
    defaultBody?: string
  }
> = {
  analyze: {
    method: 'POST',
    path: '/api/analyze',
    summary:
      'Inspects any public GitHub repository (metadata, root files, lockfiles, and package.json scripts) and generates an optimized GitHub Actions YAML pipeline.',
    defaultBody: JSON.stringify(
      {
        url: 'https://github.com/gin-gonic/gin',
        include_cache: true,
        include_docker: false,
        include_security_scan: true,
      },
      null,
      2,
    ),
  },
  generate: {
    method: 'POST',
    path: '/api/generate',
    summary:
      'Generates a tailored GitHub Actions YAML workflow directly from a stack ID and runner/security flags without querying GitHub.',
    defaultBody: JSON.stringify(
      {
        stack_id: 'rust',
        repo_name: 'acme/edge-router',
        branch: 'main',
        runner: 'ubuntu-latest',
        include_cache: true,
        include_docker: true,
        include_security_scan: false,
      },
      null,
      2,
    ),
  },
  stacks: {
    method: 'GET',
    path: '/api/stacks',
    summary:
      'Returns the full catalog of supported ecosystems, trigger files, cache strategies, and sample repositories.',
  },
  health: {
    method: 'GET',
    path: '/api/health',
    summary:
      'Checks FastAPI backend availability, API version, supported stack count, and whether GITHUB_TOKEN is configured.',
  },
}

export default function ApiPage({ onBackToAnalyzer }: ApiPageProps) {
  const [selected, setSelected] = useState<EndpointKey>('analyze')
  const [bodyText, setBodyText] = useState(ENDPOINT_DEFS.analyze.defaultBody ?? '')
  const [snippetLang, setSnippetLang] = useState<SnippetLang>('curl')
  const [sending, setSending] = useState(false)
  const [statusLine, setStatusLine] = useState<string | null>(null)
  const [responseJson, setResponseJson] = useState<string | null>(null)
  const [copiedSnippet, setCopiedSnippet] = useState(false)

  const endpoint = ENDPOINT_DEFS[selected]

  const handleSelectEndpoint = (key: EndpointKey) => {
    setSelected(key)
    setBodyText(ENDPOINT_DEFS[key].defaultBody ?? '')
    setStatusLine(null)
    setResponseJson(null)
  }

  const handleSend = async () => {
    setSending(true)
    setStatusLine(null)
    const start = performance.now()
    try {
      const init: RequestInit = {
        method: endpoint.method,
        headers: { 'Content-Type': 'application/json' },
      }
      if (endpoint.method === 'POST') {
        JSON.parse(bodyText)
        init.body = bodyText
      }
      const res = await fetch(`${API_BASE_URL}${endpoint.path}`, init)
      const elapsed = Math.round(performance.now() - start)
      const data = await res.json()
      setStatusLine(`${res.status} ${res.statusText || 'OK'} · ${elapsed} ms`)
      setResponseJson(JSON.stringify(data, null, 2))
    } catch (err) {
      const elapsed = Math.round(performance.now() - start)
      const msg = err instanceof Error ? err.message : 'Request failed'
      setStatusLine(`Error · ${elapsed} ms`)
      setResponseJson(
        JSON.stringify(
          {
            error: msg,
            hint: 'Ensure FastAPI is running on http://localhost:8000 (uvicorn main:app --reload)',
          },
          null,
          2,
        ),
      )
    } finally {
      setSending(false)
    }
  }

  const getSnippet = () => {
    const url = `${API_BASE_URL}${endpoint.path}`
    if (snippetLang === 'curl') {
      if (endpoint.method === 'GET') {
        return `curl -s ${url}`
      }
      return `curl -X POST ${url} \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyText.replace(/\s+/g, ' ')}'`
    }
    if (snippetLang === 'fetch') {
      if (endpoint.method === 'GET') {
        return `const res = await fetch('${url}');\nconst data = await res.json();`
      }
      return `const res = await fetch('${url}', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify(${bodyText}),\n});\nconst data = await res.json();`
    }
    if (endpoint.method === 'GET') {
      return `import urllib.request, json\n\nwith urllib.request.urlopen('${url}') as resp:\n    print(json.loads(resp.read()))`
    }
    return `import json, urllib.request\n\npayload = json.dumps(${bodyText}).encode()\nreq = urllib.request.Request('${url}', data=payload, headers={'Content-Type': 'application/json'})\nwith urllib.request.urlopen(req) as resp:\n    print(json.loads(resp.read()))`
  }

  const handleCopySnippet = async () => {
    await navigator.clipboard.writeText(getSnippet())
    setCopiedSnippet(true)
    setTimeout(() => setCopiedSnippet(false), 1600)
  }

  return (
    <section
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        overflow: 'hidden',
        paddingTop: '116px',
        paddingBottom: '72px',
        paddingLeft: 'clamp(20px, 5vw, 64px)',
        paddingRight: 'clamp(20px, 5vw, 64px)',
      }}
    >
      <PipelineBackdrop isAnalyzing={sending} />

      <div style={{ position: 'relative', zIndex: 10, maxWidth: '1240px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 12px',
                borderRadius: '999px',
                background: 'rgba(16,185,129,0.12)',
                border: '1px solid rgba(16,185,129,0.3)',
                color: '#6ee7b7',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              REST API · FastAPI v2.1
            </span>
            <h1
              style={{
                marginTop: '14px',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontWeight: 500,
                fontSize: 'clamp(2rem, 3.6vw, 2.9rem)',
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: '#fff',
              }}
            >
              API Explorer &amp; Live Playground
            </h1>
            <p
              style={{
                marginTop: '10px',
                fontSize: '14.5px',
                color: 'rgba(255,255,255,0.62)',
                fontFamily: "'Inter', sans-serif",
                maxWidth: '580px',
              }}
            >
              Test PipelineGenie endpoints directly against your FastAPI server or copy ready-to-run
              client snippets.
            </p>
          </div>

          <motion.button
            type="button"
            onClick={onBackToAnalyzer}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#fff',
              fontSize: '13px',
              fontWeight: 500,
              fontFamily: "'Inter', sans-serif",
              cursor: 'pointer',
            }}
          >
            ← Back to Analyzer
          </motion.button>
        </div>

        {/* Endpoint Selector */}
        <div style={{ marginTop: '26px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {(Object.keys(ENDPOINT_DEFS) as EndpointKey[]).map((key) => {
            const def = ENDPOINT_DEFS[key]
            const active = selected === key
            return (
              <motion.button
                key={key}
                type="button"
                onClick={() => handleSelectEndpoint(key)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 15px',
                  borderRadius: '999px',
                  background: active ? '#fff' : 'rgba(255,255,255,0.06)',
                  border: active ? 'none' : '1px solid rgba(255,255,255,0.15)',
                  color: active ? '#111' : '#fff',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  fontFamily: "'JetBrains Mono', monospace",
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    color: active
                      ? '#047857'
                      : def.method === 'POST'
                        ? '#6ee7b7'
                        : '#93c5fd',
                  }}
                >
                  {def.method}
                </span>
                <span>{def.path}</span>
              </motion.button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" style={{ marginTop: '24px' }}>
          {/* Left: Request Builder + Snippets */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div
              style={{
                padding: '22px',
                borderRadius: '20px',
                background: 'rgba(8, 12, 10, 0.82)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '13.5px',
                    color: '#6ee7b7',
                  }}
                >
                  {endpoint.method} {API_BASE_URL}
                  {endpoint.path}
                </span>

                <motion.button
                  type="button"
                  onClick={handleSend}
                  disabled={sending}
                  whileHover={{ scale: sending ? 1 : 1.03 }}
                  whileTap={{ scale: sending ? 1 : 0.97 }}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '999px',
                    background: '#fff',
                    color: '#111',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    fontFamily: "'Inter', sans-serif",
                    cursor: sending ? 'not-allowed' : 'pointer',
                    opacity: sending ? 0.65 : 1,
                  }}
                >
                  {sending ? 'Sending...' : 'Send Request'}
                </motion.button>
              </div>

              <p
                style={{
                  marginTop: '10px',
                  fontSize: '13px',
                  lineHeight: 1.55,
                  color: 'rgba(255,255,255,0.62)',
                }}
              >
                {endpoint.summary}
              </p>

              {endpoint.method === 'POST' && (
                <textarea
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  rows={10}
                  spellCheck={false}
                  style={{
                    marginTop: '14px',
                    width: '100%',
                    padding: '14px',
                    borderRadius: '14px',
                    background: 'rgba(0,0,0,0.6)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    color: '#ecfdf5',
                    fontSize: '12.5px',
                    lineHeight: 1.55,
                    fontFamily: "'JetBrains Mono', monospace",
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              )}
            </div>

            <div
              style={{
                padding: '20px',
                borderRadius: '20px',
                background: 'rgba(8, 12, 10, 0.8)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', gap: '6px' }}>
                  {(['curl', 'fetch', 'python'] as SnippetLang[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setSnippetLang(lang)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        background:
                          snippetLang === lang ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.05)',
                        border:
                          snippetLang === lang
                            ? '1px solid rgba(16,185,129,0.4)'
                            : '1px solid rgba(255,255,255,0.12)',
                        color: snippetLang === lang ? '#6ee7b7' : 'rgba(255,255,255,0.7)',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        fontFamily: "'Inter', sans-serif",
                        cursor: 'pointer',
                      }}
                    >
                      {lang === 'curl' ? 'cURL' : lang === 'fetch' ? 'TypeScript' : 'Python'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCopySnippet}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: '11.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {copiedSnippet ? 'Copied' : 'Copy Snippet'}
                </button>
              </div>

              <pre
                style={{
                  marginTop: '12px',
                  padding: '14px',
                  borderRadius: '12px',
                  background: 'rgba(0,0,0,0.58)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  overflowX: 'auto',
                  fontSize: '12px',
                  lineHeight: 1.55,
                  color: 'rgba(255,255,255,0.85)',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                <code>{getSnippet()}</code>
              </pre>
            </div>
          </div>

          {/* Right: Live JSON Response Viewer */}
          <div className="lg:col-span-6">
            <div
              style={{
                padding: '22px',
                borderRadius: '20px',
                background: 'rgba(8, 12, 10, 0.82)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                minHeight: '420px',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  paddingBottom: '14px',
                  borderBottom: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: '16px',
                      fontWeight: 600,
                      color: '#fff',
                    }}
                  >
                    Live Response
                  </span>
                  {statusLine && (
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        background: statusLine.startsWith('Error')
                          ? 'rgba(248,113,113,0.15)'
                          : 'rgba(16,185,129,0.15)',
                        border: statusLine.startsWith('Error')
                          ? '1px solid rgba(248,113,113,0.35)'
                          : '1px solid rgba(16,185,129,0.35)',
                        color: statusLine.startsWith('Error') ? '#fca5a5' : '#6ee7b7',
                        fontSize: '11.5px',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}
                    >
                      {statusLine}
                    </span>
                  )}
                </div>

                {responseJson && (
                  <button
                    type="button"
                    onClick={() => {
                      setResponseJson(null)
                      setStatusLine(null)
                    }}
                    aria-label="Clear API response"
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: 'rgba(255,255,255,0.07)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      color: 'rgba(255,255,255,0.8)',
                      fontSize: '11.5px',
                      cursor: 'pointer',
                    }}
                  >
                    Clear ×
                  </button>
                )}
              </div>

              {responseJson ? (
                <pre
                  style={{
                    marginTop: '14px',
                    flex: 1,
                    padding: '16px',
                    borderRadius: '14px',
                    background: 'rgba(0,0,0,0.6)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    maxHeight: '480px',
                    overflow: 'auto',
                    fontSize: '12px',
                    lineHeight: 1.55,
                    color: '#a7f3d0',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  <code>{responseJson}</code>
                </pre>
              ) : (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '32px',
                    color: 'rgba(255,255,255,0.48)',
                    fontSize: '13.5px',
                  }}
                >
                  Click &ldquo;Send Request&rdquo; to execute {endpoint.method} {endpoint.path} and
                  inspect the JSON payload.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
