import { motion } from 'framer-motion'
import type { PageView } from '../types'

interface NavbarProps {
  activePage: PageView
  historyCount: number
  onNavigate: (page: PageView) => void
  onFocusAnalyzer: () => void
}

const navLinks: { label: string; page: PageView }[] = [
  { label: 'Analyzer', page: 'analyzer' },
  { label: 'Stacks', page: 'stacks' },
  { label: 'Workflow', page: 'workflow' },
  { label: 'API', page: 'api' },
]

export default function Navbar({
  activePage,
  historyCount,
  onNavigate,
  onFocusAnalyzer,
}: NavbarProps) {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '22px clamp(20px, 4vw, 44px)',
        background:
          activePage === 'analyzer'
            ? 'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 100%)'
            : 'rgba(2, 6, 4, 0.72)',
        backdropFilter: activePage === 'analyzer' ? 'none' : 'blur(14px)',
        WebkitBackdropFilter: activePage === 'analyzer' ? 'none' : 'blur(14px)',
        borderBottom: activePage === 'analyzer' ? 'none' : '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(16px, 3vw, 40px)' }}>
        <button
          type="button"
          onClick={() => onNavigate('analyzer')}
          aria-label="PipelineGenie home"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="5" cy="12" r="2.5" />
            <circle cx="19" cy="6.5" r="2.5" />
            <circle cx="19" cy="17.5" r="2.5" />
            <path d="M7.5 12h3.2c1.6 0 2.5-.8 3.1-2.2l.8-1.6c.4-.9 1.1-1.7 1.9-1.7" />
            <path d="M7.5 12h3.2c1.6 0 2.5.8 3.1 2.2l.8 1.6c.4.9 1.1 1.7 1.9 1.7" />
          </svg>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {navLinks.map((link) => {
            const isActive = activePage === link.page
            return (
              <motion.button
                key={link.page}
                type="button"
                onClick={() => onNavigate(link.page)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: isActive
                    ? '1px solid rgba(16,185,129,0.4)'
                    : '1px solid transparent',
                  background: isActive ? 'rgba(16,185,129,0.14)' : 'transparent',
                  fontSize: '14px',
                  fontWeight: isActive ? 600 : 500,
                  fontFamily: "'Inter', sans-serif",
                  color: isActive ? '#ecfdf5' : 'rgba(255,255,255,0.78)',
                  cursor: 'pointer',
                }}
              >
                {link.label}
                {link.page === 'workflow' && historyCount > 0 && (
                  <span
                    style={{
                      padding: '1px 6px',
                      borderRadius: '999px',
                      background: '#10b981',
                      color: '#03120c',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    {historyCount}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
      </div>

      <motion.button
        type="button"
        onClick={onFocusAnalyzer}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        style={{
          padding: '11px 22px',
          borderRadius: '999px',
          fontSize: '14px',
          fontWeight: 600,
          fontFamily: "'Inter', sans-serif",
          color: '#111',
          border: 'none',
          cursor: 'pointer',
          background: '#fff',
          boxShadow: '0 4px 18px rgba(0,0,0,0.25)',
          whiteSpace: 'nowrap',
        }}
      >
        Analyze Repo
      </motion.button>
    </motion.nav>
  )
}
