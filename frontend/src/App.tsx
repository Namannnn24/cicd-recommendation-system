import { useRef, useState } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import StacksPage from './components/StacksPage'
import WorkflowPage from './components/WorkflowPage'
import ApiPage from './components/ApiPage'
import { API_BASE_URL } from './data/stacks'
import type { AnalyzeResult, HistoryItem, PageView, PipelineOptions } from './types'
import './index.css'

const SAMPLE_URLS = [
  'https://github.com/spring-projects/spring-boot',
  'https://github.com/pallets/flask',
  'https://github.com/gin-gonic/gin',
  'https://github.com/rust-lang/ripgrep',
  'https://github.com/facebook/react',
]

function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [activePage, setActivePage] = useState<PageView>('analyzer')
  const [url, setUrl] = useState('')
  const [options, setOptions] = useState<PipelineOptions>({
    branch: 'main',
    runner: 'ubuntu-latest',
    include_cache: true,
    include_docker: false,
    include_security_scan: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [sampleIndex, setSampleIndex] = useState(0)

  const recordHistory = (data: AnalyzeResult) => {
    const entry: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      result: data,
    }
    setHistory((prev) => [entry, ...prev].slice(0, 12))
  }

  const handleAnalyze = async (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? url).trim()
    if (!targetUrl) return

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: targetUrl,
          runner: options.runner,
          include_cache: options.include_cache,
          include_docker: options.include_docker ? true : null,
          include_security_scan: options.include_security_scan,
        }),
      })
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`)
      }
      const data: AnalyzeResult = await response.json()
      setResult(data)
      recordHistory(data)
    } catch (err) {
      console.error('Error connecting to backend', err)
      setError(
        'Could not connect to the FastAPI backend at http://localhost:8000/api/analyze. Start it with: uvicorn main:app --reload',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateCustom = async (payload: {
    stack_id: string
    repo_name: string
    options: PipelineOptions
  }) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stack_id: payload.stack_id,
          repo_name: payload.repo_name,
          branch: payload.options.branch,
          runner: payload.options.runner,
          include_cache: payload.options.include_cache,
          include_docker: payload.options.include_docker,
          include_security_scan: payload.options.include_security_scan,
        }),
      })
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`)
      }
      const data: AnalyzeResult = await response.json()
      setResult(data)
      recordHistory(data)
    } catch (err) {
      console.error('Error generating template', err)
      setError(
        'Could not connect to the FastAPI backend at http://localhost:8000/api/generate. Start it with: uvicorn main:app --reload',
      )
    } finally {
      setLoading(false)
    }
  }

  const handleFocusAnalyzer = () => {
    setActivePage('analyzer')
    setTimeout(() => {
      inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      inputRef.current?.focus()
    }, 60)
  }

  const handleRunSample = () => {
    const nextUrl = SAMPLE_URLS[sampleIndex % SAMPLE_URLS.length]
    setSampleIndex((prev) => prev + 1)
    setUrl(nextUrl)
    setActivePage('analyzer')
    void handleAnalyze(nextUrl)
  }

  const handleAnalyzeFromStacks = (repoUrl: string) => {
    setUrl(repoUrl)
    setActivePage('analyzer')
    void handleAnalyze(repoUrl)
  }

  const handleTemplateFromStacks = (stackId: string) => {
    setActivePage('workflow')
    void handleGenerateCustom({
      stack_id: stackId,
      repo_name: 'acme/service',
      options,
    })
  }

  return (
    <div className="w-full min-h-screen">
      <Navbar
        activePage={activePage}
        historyCount={history.length}
        onNavigate={(page) => {
          setError(null)
          setActivePage(page)
        }}
        onFocusAnalyzer={handleFocusAnalyzer}
      />

      {activePage === 'analyzer' && (
        <Hero
          inputRef={inputRef}
          url={url}
          setUrl={setUrl}
          options={options}
          setOptions={setOptions}
          loading={loading}
          error={error}
          result={result}
          onAnalyze={handleAnalyze}
          onClearResult={() => setResult(null)}
          onRunSample={handleRunSample}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'stacks' && (
        <StacksPage
          onAnalyzeRepo={handleAnalyzeFromStacks}
          onGenerateTemplate={handleTemplateFromStacks}
          onBackToAnalyzer={() => setActivePage('analyzer')}
        />
      )}

      {activePage === 'workflow' && (
        <WorkflowPage
          currentResult={result}
          history={history}
          loading={loading}
          error={error}
          onSelectResult={(selected) => setResult(selected)}
          onClearResult={() => setResult(null)}
          onRemoveHistory={(id) =>
            setHistory((prev) => prev.filter((item) => item.id !== id))
          }
          onGenerateCustom={handleGenerateCustom}
          onBackToAnalyzer={() => setActivePage('analyzer')}
        />
      )}

      {activePage === 'api' && (
        <ApiPage onBackToAnalyzer={() => setActivePage('analyzer')} />
      )}
    </div>
  )
}

export default App
