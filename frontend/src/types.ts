export type PageView = 'analyzer' | 'stacks' | 'workflow' | 'api'

export interface PipelineStage {
  name: string
  detail: string
}

export interface PipelineOptions {
  branch: string
  runner: string
  include_cache: boolean
  include_docker: boolean
  include_security_scan: boolean
}

export interface AnalyzeResult {
  status: string
  stack_id?: string
  detected_technology: string
  repo_name?: string
  default_branch?: string
  description?: string
  analysis_source?: 'github_api' | 'heuristic_fallback' | 'template_generator'
  detected_files?: string[]
  stages?: PipelineStage[]
  options_applied?: PipelineOptions
  recommended_workflow: string
  message: string
}

export interface StackCatalogItem {
  id: string
  name: string
  category: string
  trigger_files: string[]
  cache_strategy: string
  sample_repo: string
  description: string
  default_steps: string[]
}

export interface HistoryItem {
  id: string
  createdAt: string
  result: AnalyzeResult
}
