import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import PipelineBackdrop from './PipelineBackdrop'
import { API_BASE_URL, FALLBACK_STACKS } from '../data/stacks'
import type { StackCatalogItem } from '../types'

interface StacksPageProps {
  onAnalyzeRepo: (repoUrl: string) => void
  onGenerateTemplate: (stackId: string) => void
  onBackToAnalyzer: () => void
}

export default function StacksPage({
  onAnalyzeRepo,
  onGenerateTemplate,
  onBackToAnalyzer,
}: StacksPageProps) {
  const [stacks, setStacks] = useState<StackCatalogItem[]>(FALLBACK_STACKS)
  const [liveSynced, setLiveSynced] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  useEffect(() => {
    let active = true
    fetch(`${API_BASE_URL}/api/stacks`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Offline'))))
      .then((data) => {
        if (active && Array.isArray(data.stacks)) {
          setStacks(data.stacks)
          setLiveSynced(true)
        }
      })
      .catch(() => {
        if (active) setLiveSynced(false)
      })
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(() => {
    const unique = Array.from(new Set(stacks.map((s) => s.category)))
    return ['All', ...unique]
  }, [stacks])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return stacks.filter((stack) => {
      const catMatch = selectedCategory === 'All' || stack.category === selectedCategory
      if (!catMatch) return false
      if (!q) return true
      return (
        stack.name.toLowerCase().includes(q) ||
        stack.description.toLowerCase().includes(q) ||
        stack.trigger_files.some((f) => f.toLowerCase().includes(q))
      )
    })
  }, [stacks, query, selectedCategory])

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
      <PipelineBackdrop />

      <div style={{ position: 'relative', zIndex: 10, maxWidth: '1240px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '20px',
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
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '999px',
                  background: '#10b981',
                }}
              />
              {liveSynced ? 'Live Catalog · /api/stacks' : 'Built-in Stack Catalog'}
            </span>
            <h1
              style={{
                marginTop: '14px',
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontWeight: 500,
                fontSize: 'clamp(2rem, 3.6vw, 3rem)',
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                color: '#fff',
              }}
            >
              Supported Stacks &amp; Templates
            </h1>
            <p
              style={{
                marginTop: '10px',
                fontSize: '14.5px',
                color: 'rgba(255,255,255,0.62)',
                fontFamily: "'Inter', sans-serif",
                maxWidth: '560px',
                lineHeight: 1.55,
              }}
            >
              Inspect {stacks.length} ecosystems detected automatically from repository lockfiles,
              manifests, and primary languages—or launch a template directly.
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

        {/* Search + Category Filter Bar */}
        <div
          style={{
            marginTop: '28px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stacks or trigger files (e.g. Cargo.toml, go.mod, pytest)..."
            style={{
              flex: '1 1 280px',
              maxWidth: '420px',
              padding: '11px 16px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: '#fff',
              fontSize: '13.5px',
              fontFamily: "'Inter', sans-serif",
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {categories.map((cat) => {
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '999px',
                    background: active ? '#fff' : 'rgba(255,255,255,0.06)',
                    border: active ? 'none' : '1px solid rgba(255,255,255,0.14)',
                    color: active ? '#111' : 'rgba(255,255,255,0.75)',
                    fontSize: '12.5px',
                    fontWeight: active ? 600 : 500,
                    fontFamily: "'Inter', sans-serif",
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        {/* Stack Grid */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
          style={{ marginTop: '28px' }}
        >
          {filtered.map((stack, idx) => (
            <motion.div
              key={stack.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25) }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '22px',
                borderRadius: '18px',
                background: 'rgba(8, 12, 10, 0.78)',
                border: '1px solid rgba(255,255,255,0.14)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <h2
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: '18px',
                      fontWeight: 600,
                      color: '#fff',
                    }}
                  >
                    {stack.name}
                  </h2>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: 'rgba(16,185,129,0.12)',
                      border: '1px solid rgba(16,185,129,0.28)',
                      color: '#6ee7b7',
                      fontSize: '11px',
                      fontWeight: 600,
                      fontFamily: "'Inter', sans-serif",
                    }}
                  >
                    {stack.category}
                  </span>
                </div>

                <p
                  style={{
                    marginTop: '10px',
                    fontSize: '13px',
                    lineHeight: 1.55,
                    color: 'rgba(255,255,255,0.62)',
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {stack.description}
                </p>

                <div style={{ marginTop: '14px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {stack.trigger_files.map((file) => (
                    <span
                      key={file}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'rgba(255,255,255,0.78)',
                        fontSize: '11px',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}
                    >
                      {file}
                    </span>
                  ))}
                </div>

                <p
                  style={{
                    marginTop: '12px',
                    fontSize: '11.5px',
                    color: 'rgba(167,243,208,0.75)',
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  Cache: {stack.cache_strategy}
                </p>
              </div>

              <div
                style={{
                  marginTop: '18px',
                  paddingTop: '14px',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <motion.button
                  type="button"
                  onClick={() => onGenerateTemplate(stack.id)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: '999px',
                    background: '#fff',
                    color: '#111',
                    border: 'none',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    fontFamily: "'Inter', sans-serif",
                    cursor: 'pointer',
                  }}
                >
                  Open Template
                </motion.button>
                <motion.button
                  type="button"
                  onClick={() => onAnalyzeRepo(stack.sample_repo)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    fontFamily: "'Inter', sans-serif",
                    cursor: 'pointer',
                  }}
                >
                  Analyze Sample
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
