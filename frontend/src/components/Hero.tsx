import { type FormEvent, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import PipelineBackdrop from './PipelineBackdrop'
import WorkflowTerminal from './WorkflowTerminal'
import type { AnalyzeResult, PageView, PipelineOptions } from '../types'

interface HeroProps {
  inputRef: RefObject<HTMLInputElement | null>
  url: string
  setUrl: (value: string) => void
  options: PipelineOptions
  setOptions: (updater: (prev: PipelineOptions) => PipelineOptions) => void
  loading: boolean
  error: string | null
  result: AnalyzeResult | null
  onAnalyze: (targetUrl?: string) => Promise<void>
  onClearResult: () => void
  onRunSample: () => void
  onNavigate: (page: PageView) => void
}

const sampleRepos = [
  { label: 'Java / Maven', url: 'https://github.com/spring-projects/spring-boot' },
  { label: 'Python / Flask', url: 'https://github.com/pallets/flask' },
  { label: 'Go / Gin', url: 'https://github.com/gin-gonic/gin' },
  { label: 'Rust / Ripgrep', url: 'https://github.com/rust-lang/ripgrep' },
  { label: 'Node / React', url: 'https://github.com/facebook/react' },
]

export default function Hero({
  inputRef,
  url,
  setUrl,
  options,
  setOptions,
  loading,
  error,
  result,
  onAnalyze,
  onClearResult,
  onRunSample,
  onNavigate,
}: HeroProps) {
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    await onAnalyze()
  }

  return (
    <section
      id="top"
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <PipelineBackdrop
        isAnalyzing={loading}
        detectedTechnology={result?.detected_technology}
      />

      <div
        className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-10"
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          width: '100%',
          paddingTop: '19vh',
          paddingLeft: 'clamp(24px, 5vw, 64px)',
          paddingRight: 'clamp(24px, 5vw, 64px)',
          paddingBottom: '104px',
        }}
      >
        <div style={{ maxWidth: '580px', width: '100%' }}>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              borderRadius: '999px',
              padding: '6px 16px 6px 6px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.16)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              width: 'fit-content',
            }}
          >
            <div style={{ display: 'flex' }}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, #10b981, #047857)',
                    border: '2px solid rgba(10,20,16,0.9)',
                    marginLeft: i === 0 ? 0 : '-8px',
                  }}
                />
              ))}
            </div>
            <span
              style={{
                fontSize: '12.5px',
                color: 'rgba(255,255,255,0.75)',
                fontFamily: "'Inter', sans-serif",
              }}
            >
              We&apos;re trusted by{' '}
              <strong style={{ color: '#fff', fontWeight: 600 }}>DevOps teams worldwide</strong>
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: 'easeOut' }}
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontWeight: 500,
              fontSize: 'clamp(2.4rem, 4.6vw, 4.1rem)',
              lineHeight: 1.08,
              letterSpacing: '-0.02em',
              color: '#fff',
              marginTop: '22px',
              maxWidth: '560px',
            }}
          >
            Pipelines That
            <br />
            Light the Way
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.42, ease: 'easeOut' }}
            style={{
              marginTop: '16px',
              fontSize: '15px',
              lineHeight: 1.6,
              color: 'rgba(255,255,255,0.62)',
              fontFamily: "'Inter', sans-serif",
              maxWidth: '410px',
            }}
          >
            Paste any GitHub repository URL or <code style={{ color: '#6ee7b7' }}>owner/repo</code>{' '}
            to inspect its stack and engineer production-ready GitHub Actions YAML.
          </motion.p>

          <motion.form
            id="analyzer"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.58, ease: 'easeOut' }}
            style={{
              marginTop: '26px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              maxWidth: '540px',
              padding: '6px 6px 6px 18px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.18)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <span
              style={{
                color: '#10b981',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '13px',
                fontWeight: 500,
                userSelect: 'none',
              }}
            >
              &gt;_
            </span>
            <input
              ref={inputRef}
              type="text"
              required
              placeholder="https://github.com/owner/repo or owner/repo"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#fff',
                fontSize: '14px',
                fontFamily: "'Inter', sans-serif",
              }}
            />
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.03 }}
              whileTap={{ scale: loading ? 1 : 0.97 }}
              style={{
                padding: '12px 24px',
                borderRadius: '999px',
                background: '#0a0a0a',
                color: '#fff',
                fontSize: '14px',
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
                border: '1px solid rgba(255,255,255,0.15)',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.65 : 1,
                whiteSpace: 'nowrap',
              }}
            >
              {loading ? 'Inspecting...' : 'Get Started'}
            </motion.button>
          </motion.form>

          {/* Compact Pipeline Option Toggles */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.66, ease: 'easeOut' }}
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '14px',
            }}
          >
            {[
              { key: 'include_cache' as const, label: 'Dependency Cache' },
              { key: 'include_docker' as const, label: 'Docker Build' },
              { key: 'include_security_scan' as const, label: 'Trivy Security' },
            ].map((toggle) => {
              const active = options[toggle.key]
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({ ...prev, [toggle.key]: !prev[toggle.key] }))
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 11px',
                    borderRadius: '999px',
                    background: active ? 'rgba(16,185,129,0.16)' : 'rgba(255,255,255,0.04)',
                    border: active
                      ? '1px solid rgba(16,185,129,0.42)'
                      : '1px solid rgba(255,255,255,0.12)',
                    color: active ? '#a7f3d0' : 'rgba(255,255,255,0.6)',
                    fontSize: '12px',
                    fontWeight: 500,
                    fontFamily: "'Inter', sans-serif",
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '999px',
                      background: active ? '#10b981' : 'rgba(255,255,255,0.28)',
                    }}
                  />
                  {toggle.label}
                </button>
              )
            })}
          </motion.div>

          {/* Sample Play & Diverse Stack Chips */}
          <motion.div
            id="stacks"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.74, ease: 'easeOut' }}
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '18px',
            }}
          >
            <motion.button
              type="button"
              onClick={onRunSample}
              aria-label="Run sample repository"
              title="Run next sample repository"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.93 }}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                cursor: 'pointer',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff">
                <path d="M8 5v14l11-7z" />
              </svg>
            </motion.button>

            {sampleRepos.map((sample) => (
              <motion.button
                key={sample.label}
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setUrl(sample.url)
                  void onAnalyze(sample.url)
                }}
                style={{
                  padding: '7px 13px',
                  borderRadius: '999px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  color: 'rgba(255,255,255,0.78)',
                  fontSize: '12px',
                  fontWeight: 500,
                  fontFamily: "'Inter', sans-serif",
                  cursor: 'pointer',
                }}
              >
                {sample.label}
              </motion.button>
            ))}

            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNavigate('stacks')}
              style={{
                padding: '7px 13px',
                borderRadius: '999px',
                background: 'rgba(16,185,129,0.12)',
                border: '1px solid rgba(16,185,129,0.32)',
                color: '#6ee7b7',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
                cursor: 'pointer',
              }}
            >
              All 11 Stacks →
            </motion.button>
          </motion.div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                style={{
                  marginTop: '16px',
                  maxWidth: '540px',
                  padding: '12px 16px',
                  borderRadius: '14px',
                  background: 'rgba(24, 12, 14, 0.78)',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  color: '#fca5a5',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div style={{ width: '100%', maxWidth: '610px' }}>
          <AnimatePresence mode="wait">
            {result && (
              <WorkflowTerminal
                key={result.detected_technology + result.recommended_workflow.slice(0, 32)}
                result={result}
                onClose={onClearResult}
                onOpenStudio={() => onNavigate('workflow')}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom-left Service & GitHub Quick Buttons */}
      <div
        style={{
          position: 'absolute',
          bottom: '30px',
          left: 'clamp(24px, 5vw, 64px)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <motion.a
          href="https://github.com/Namannnn24/cicd-recommendation-system"
          target="_blank"
          rel="noreferrer"
          aria-label="Open GitHub repository"
          title="GitHub Repository"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.78)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
        </motion.a>

        <motion.button
          type="button"
          onClick={() => onNavigate('stacks')}
          aria-label="Open Stacks Catalog"
          title="Stacks & Templates"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.78)',
            cursor: 'pointer',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m12 2 9 4.5-9 4.5-9-4.5Z" />
            <path d="m3 12 9 4.5 9-4.5" />
            <path d="m3 17.5 9 4.5 9-4.5" />
          </svg>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => onNavigate('api')}
          aria-label="Open REST API Playground"
          title="REST API Playground"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '999px',
            border: '1px solid rgba(255,255,255,0.22)',
            background: 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.78)',
            cursor: 'pointer',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
        </motion.button>
      </div>
    </section>
  )
}
