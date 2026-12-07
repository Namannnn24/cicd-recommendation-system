import { useState } from 'react'
import { motion } from 'framer-motion'
import type { AnalyzeResult } from '../types'

interface WorkflowTerminalProps {
  result: AnalyzeResult
  onClose: () => void
  onOpenStudio?: () => void
  maxHeight?: string
}

export default function WorkflowTerminal({
  result,
  onClose,
  onOpenStudio,
  maxHeight = '340px',
}: WorkflowTerminalProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.recommended_workflow)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownload = () => {
    const blob = new Blob([result.recommended_workflow], { type: 'text/yaml' })
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = 'ci.yml'
    link.click()
    URL.revokeObjectURL(downloadUrl)
  }

  const sourceBadge =
    result.analysis_source === 'github_api'
      ? 'Live GitHub API'
      : result.analysis_source === 'template_generator'
        ? 'Studio Template'
        : 'Smart Heuristic'

  return (
    <motion.div
      id="workflow"
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.96 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{
        width: '100%',
        borderRadius: '20px',
        background: 'rgba(8, 12, 10, 0.82)',
        border: '1px solid rgba(255,255,255,0.16)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '18px 22px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ flex: 1, minWidth: '200px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: '18px',
                fontWeight: 600,
                color: '#fff',
                letterSpacing: '-0.01em',
              }}
            >
              Generated Workflow
            </h2>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                fontSize: '11px',
                color: 'rgba(255,255,255,0.65)',
                fontFamily: "'Inter', sans-serif",
              }}
            >
              {sourceBadge}
            </span>
          </div>
          <p
            style={{
              marginTop: '5px',
              fontSize: '12.5px',
              color: 'rgba(255,255,255,0.62)',
              fontFamily: "'Inter', sans-serif",
              lineHeight: 1.45,
            }}
          >
            {result.message}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 12px',
              borderRadius: '999px',
              background: 'rgba(16,185,129,0.14)',
              border: '1px solid rgba(16,185,129,0.34)',
              color: '#6ee7b7',
              fontSize: '12px',
              fontWeight: 600,
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '999px',
                background: '#10b981',
              }}
            />
            {result.detected_technology}
          </div>

          <motion.button
            type="button"
            onClick={onClose}
            aria-label="Exit generated workflow"
            title="Close generated code"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: 'rgba(255,255,255,0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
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
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </motion.button>
        </div>
      </div>

      {result.detected_files && result.detected_files.length > 0 && (
        <div
          style={{
            padding: '10px 22px 0',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              color: 'rgba(255,255,255,0.45)',
              fontFamily: "'Inter', sans-serif",
              marginRight: '4px',
            }}
          >
            Detected files:
          </span>
          {result.detected_files.slice(0, 5).map((file) => (
            <span
              key={file}
              style={{
                padding: '2px 8px',
                borderRadius: '6px',
                background: 'rgba(16,185,129,0.08)',
                border: '1px solid rgba(16,185,129,0.2)',
                color: '#a7f3d0',
                fontSize: '11px',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {file}
            </span>
          ))}
        </div>
      )}

      <div style={{ padding: '14px 16px 16px' }}>
        <div
          style={{
            borderRadius: '14px',
            background: 'rgba(0,0,0,0.58)',
            border: '1px solid rgba(255,255,255,0.1)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '999px',
                  background: '#10b981',
                }}
              />
              <span
                style={{
                  fontSize: '12px',
                  color: 'rgba(255,255,255,0.6)',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                .github/workflows/ci.yml
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {onOpenStudio && (
                <motion.button
                  type="button"
                  onClick={onOpenStudio}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    background: 'rgba(16,185,129,0.12)',
                    border: '1px solid rgba(16,185,129,0.32)',
                    color: '#6ee7b7',
                    fontSize: '11.5px',
                    fontWeight: 500,
                    fontFamily: "'Inter', sans-serif",
                    cursor: 'pointer',
                  }}
                >
                  Open Studio
                </motion.button>
              )}
              <motion.button
                type="button"
                onClick={handleDownload}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.82)',
                  fontSize: '11.5px',
                  fontWeight: 500,
                  fontFamily: "'Inter', sans-serif",
                  cursor: 'pointer',
                }}
              >
                Download
              </motion.button>
              <motion.button
                type="button"
                onClick={handleCopy}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  background: copied ? 'rgba(16,185,129,0.22)' : '#fff',
                  border: copied ? '1px solid rgba(16,185,129,0.5)' : 'none',
                  color: copied ? '#6ee7b7' : '#111',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  fontFamily: "'Inter', sans-serif",
                  cursor: 'pointer',
                }}
              >
                {copied ? 'Copied' : 'Copy YAML'}
              </motion.button>
              <motion.button
                type="button"
                onClick={onClose}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: 'rgba(248,113,113,0.12)',
                  border: '1px solid rgba(248,113,113,0.3)',
                  color: '#fca5a5',
                  fontSize: '11.5px',
                  fontWeight: 500,
                  fontFamily: "'Inter', sans-serif",
                  cursor: 'pointer',
                }}
              >
                Exit
              </motion.button>
            </div>
          </div>

          <pre
            style={{
              margin: 0,
              padding: '16px',
              maxHeight,
              overflow: 'auto',
              fontSize: '12.5px',
              lineHeight: 1.6,
              color: 'rgba(236, 253, 245, 0.92)',
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            <code>{result.recommended_workflow}</code>
          </pre>
        </div>
      </div>
    </motion.div>
  )
}
