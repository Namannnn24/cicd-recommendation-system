import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import PipelineBackdrop from './PipelineBackdrop'
import WorkflowTerminal from './WorkflowTerminal'
import { FALLBACK_STACKS } from '../data/stacks'
import type { AnalyzeResult, HistoryItem, PipelineOptions } from '../types'

interface WorkflowPageProps {
  currentResult: AnalyzeResult | null
  history: HistoryItem[]
  loading: boolean
  error: string | null
  onSelectResult: (result: AnalyzeResult) => void
  onClearResult: () => void
  onRemoveHistory: (id: string) => void
  onGenerateCustom: (payload: {
    stack_id: string
    repo_name: string
    options: PipelineOptions
  }) => Promise<void>
  onBackToAnalyzer: () => void
}

export default function WorkflowPage({
  currentResult,
  history,
  loading,
  error,
  onSelectResult,
  onClearResult,
  onRemoveHistory,
  onGenerateCustom,
  onBackToAnalyzer,
}: WorkflowPageProps) {
  const [stackId, setStackId] = useState(currentResult?.stack_id ?? 'python')
  const [repoName, setRepoName] = useState(currentResult?.repo_name ?? 'acme/pipeline-service')
  const [branch, setBranch] = useState(currentResult?.default_branch ?? 'main')
  const [runner, setRunner] = useState(currentResult?.options_applied?.runner ?? 'ubuntu-latest')
  const [includeCache, setIncludeCache] = useState(
    currentResult?.options_applied?.include_cache ?? true,
  )
  const [includeDocker, setIncludeDocker] = useState(
    currentResult?.options_applied?.include_docker ?? false,
  )
  const [includeSecurity, setIncludeSecurity] = useState(
    currentResult?.options_applied?.include_security_scan ?? false,
  )

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    await onGenerateCustom({
      stack_id: stackId,
      repo_name: repoName.trim() || 'owner/project',
      options: {
        branch: branch.trim() || 'main',
        runner,
        include_cache: includeCache,
        include_docker: includeDocker,
        include_security_scan: includeSecurity,
      },
    })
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
      <PipelineBackdrop
        isAnalyzing={loading}
        detectedTechnology={currentResult?.detected_technology}
      />

      <div style={{ position: 'relative', zIndex: 10, maxWidth: '1260px', margin: '0 auto' }}>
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
              Workflow Studio · /api/generate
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
              Customize &amp; Inspect Pipelines
            </h1>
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

        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          style={{ marginTop: '28px', alignItems: 'start' }}
        >
          {/* Left Column: Builder + History */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <form
              onSubmit={handleSubmit}
              style={{
                padding: '22px',
                borderRadius: '20px',
                background: 'rgba(8, 12, 10, 0.8)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <h2
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: '17px',
                  fontWeight: 600,
                  color: '#fff',
                }}
              >
                Pipeline Configuration
              </h2>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                  Technology Stack
                </span>
                <select
                  value={stackId}
                  onChange={(e) => setStackId(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'rgba(0,0,0,0.6)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: '13.5px',
                    fontFamily: "'Inter', sans-serif",
                    outline: 'none',
                  }}
                >
                  {FALLBACK_STACKS.map((s) => (
                    <option key={s.id} value={s.id} style={{ background: '#09120e' }}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                    Repository Name
                  </span>
                  <input
                    type="text"
                    value={repoName}
                    onChange={(e) => setRepoName(e.target.value)}
                    placeholder="owner/repo"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(0,0,0,0.6)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      color: '#fff',
                      fontSize: '13px',
                      fontFamily: "'JetBrains Mono', monospace",
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                    Target Branch
                  </span>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="main"
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'rgba(0,0,0,0.6)',
                      border: '1px solid rgba(255,255,255,0.16)',
                      color: '#fff',
                      fontSize: '13px',
                      fontFamily: "'JetBrains Mono', monospace",
                      outline: 'none',
                    }}
                  />
                </label>
              </div>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                  GitHub Runner OS
                </span>
                <select
                  value={runner}
                  onChange={(e) => setRunner(e.target.value)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'rgba(0,0,0,0.6)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: '13px',
                    fontFamily: "'JetBrains Mono', monospace",
                    outline: 'none',
                  }}
                >
                  <option value="ubuntu-latest" style={{ background: '#09120e' }}>
                    ubuntu-latest
                  </option>
                  <option value="macos-latest" style={{ background: '#09120e' }}>
                    macos-latest
                  </option>
                  <option value="windows-latest" style={{ background: '#09120e' }}>
                    windows-latest
                  </option>
                </select>
              </label>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '4px' }}>
                {[
                  { label: 'Dependency Cache', val: includeCache, set: setIncludeCache },
                  { label: 'Docker Buildx', val: includeDocker, set: setIncludeDocker },
                  { label: 'Trivy Security', val: includeSecurity, set: setIncludeSecurity },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => item.set(!item.val)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '999px',
                      background: item.val ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.05)',
                      border: item.val
                        ? '1px solid rgba(16,185,129,0.4)'
                        : '1px solid rgba(255,255,255,0.14)',
                      color: item.val ? '#a7f3d0' : 'rgba(255,255,255,0.62)',
                      fontSize: '12px',
                      fontWeight: 500,
                      fontFamily: "'Inter', sans-serif",
                      cursor: 'pointer',
                    }}
                  >
                    {item.val ? '✓ ' : ''}
                    {item.label}
                  </button>
                ))}
              </div>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: loading ? 1 : 1.02 }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                style={{
                  marginTop: '6px',
                  padding: '12px 20px',
                  borderRadius: '999px',
                  background: '#fff',
                  color: '#111',
                  border: 'none',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  fontFamily: "'Inter', sans-serif",
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.65 : 1,
                }}
              >
                {loading ? 'Generating YAML...' : 'Generate Custom Workflow'}
              </motion.button>

              {error && (
                <p style={{ fontSize: '12.5px', color: '#fca5a5', lineHeight: 1.45 }}>{error}</p>
              )}
            </form>

            {/* Session History */}
            <div
              style={{
                padding: '20px',
                borderRadius: '20px',
                background: 'rgba(8, 12, 10, 0.78)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <h3
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#fff',
                  }}
                >
                  Session History ({history.length})
                </h3>
              </div>

              {history.length === 0 ? (
                <p
                  style={{
                    marginTop: '10px',
                    fontSize: '12.5px',
                    color: 'rgba(255,255,255,0.5)',
                  }}
                >
                  Generated workflows from this session will appear here.
                </p>
              ) : (
                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {history.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '9px 12px',
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectResult(item.result)}
                        style={{
                          flex: 1,
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: '#fff',
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 600,
                            fontFamily: "'Inter', sans-serif",
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.result.repo_name ?? item.result.detected_technology}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: '#6ee7b7',
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        >
                          {item.result.detected_technology} · {item.createdAt}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveHistory(item.id)}
                        aria-label="Remove history entry"
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '999px',
                          background: 'transparent',
                          border: '1px solid rgba(255,255,255,0.15)',
                          color: 'rgba(255,255,255,0.65)',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Visual Stages + YAML Terminal */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {currentResult?.stages && currentResult.stages.length > 0 && (
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: '18px',
                  background: 'rgba(8, 12, 10, 0.78)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    color: 'rgba(255,255,255,0.55)',
                    fontFamily: "'Inter', sans-serif",
                    marginBottom: '12px',
                  }}
                >
                  Pipeline Execution Graph
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                  {currentResult.stages.map((stage, idx) => (
                    <div
                      key={stage.name + idx}
                      style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                    >
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: '12px',
                          background: 'rgba(16,185,129,0.1)',
                          border: '1px solid rgba(16,185,129,0.28)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#ecfdf5',
                            fontFamily: "'Inter', sans-serif",
                          }}
                        >
                          {stage.name}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: '#6ee7b7',
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        >
                          {stage.detail}
                        </div>
                      </div>
                      {idx < currentResult.stages!.length - 1 && (
                        <span style={{ color: 'rgba(16,185,129,0.6)', fontSize: '14px' }}>→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              {currentResult ? (
                <WorkflowTerminal
                  key={currentResult.recommended_workflow.slice(0, 40)}
                  result={currentResult}
                  onClose={onClearResult}
                  maxHeight="460px"
                />
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    padding: '48px 28px',
                    borderRadius: '20px',
                    background: 'rgba(8, 12, 10, 0.72)',
                    border: '1px dashed rgba(255,255,255,0.18)',
                    textAlign: 'center',
                  }}
                >
                  <p
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: '18px',
                      fontWeight: 500,
                      color: '#fff',
                    }}
                  >
                    No active workflow selected
                  </p>
                  <p
                    style={{
                      marginTop: '8px',
                      fontSize: '13.5px',
                      color: 'rgba(255,255,255,0.58)',
                    }}
                  >
                    Use the builder on the left or analyze a GitHub repository to preview its YAML.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
