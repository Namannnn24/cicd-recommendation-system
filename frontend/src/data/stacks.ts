import type { StackCatalogItem } from '../types'

export const API_BASE_URL = 'http://localhost:8000'

export const FALLBACK_STACKS: StackCatalogItem[] = [
  {
    id: 'node',
    name: 'Node.js / TypeScript',
    category: 'JavaScript',
    trigger_files: ['package.json', 'tsconfig.json', 'pnpm-lock.yaml', 'yarn.lock'],
    cache_strategy: 'npm / pnpm / yarn lockfile caching',
    sample_repo: 'https://github.com/facebook/react',
    description:
      'Auto-detects npm, pnpm, yarn, or bun and wires lint, build, and test scripts from package.json.',
    default_steps: ['actions/checkout@v4', 'actions/setup-node@v4', 'Install & Build', 'Run Tests'],
  },
  {
    id: 'python',
    name: 'Python',
    category: 'Backend & ML',
    trigger_files: ['pyproject.toml', 'requirements.txt', 'uv.lock', 'poetry.lock', 'Pipfile'],
    cache_strategy: 'pip / uv / poetry dependency cache',
    sample_repo: 'https://github.com/pallets/flask',
    description:
      'Supports pip, Poetry, and uv with Ruff/Flake8 linting and Pytest test execution.',
    default_steps: ['actions/checkout@v4', 'actions/setup-python@v5', 'Install Deps', 'Lint & Pytest'],
  },
  {
    id: 'java-maven',
    name: 'Java (Maven)',
    category: 'JVM',
    trigger_files: ['pom.xml'],
    cache_strategy: 'Maven local repository (~/.m2) cache',
    sample_repo: 'https://github.com/spring-projects/spring-boot',
    description:
      'Configures Eclipse Temurin JDK 21 with Maven dependency caching and Surefire artifact uploads.',
    default_steps: ['actions/checkout@v4', 'actions/setup-java@v4', 'mvn package', 'Upload Reports'],
  },
  {
    id: 'java-gradle',
    name: 'Java / Kotlin (Gradle)',
    category: 'JVM',
    trigger_files: ['build.gradle', 'build.gradle.kts', 'settings.gradle'],
    cache_strategy: 'gradle/actions/setup-gradle cache',
    sample_repo: 'https://github.com/spring-projects/spring-framework',
    description:
      'Uses official gradle/actions/setup-gradle with JDK 21 and build artifact verification.',
    default_steps: ['actions/checkout@v4', 'actions/setup-java@v4', 'setup-gradle@v4', './gradlew check'],
  },
  {
    id: 'go',
    name: 'Go',
    category: 'Systems & Cloud',
    trigger_files: ['go.mod', 'go.sum'],
    cache_strategy: 'actions/setup-go module cache',
    sample_repo: 'https://github.com/gin-gonic/gin',
    description:
      'Runs go vet, race-enabled go test, and binary compilation with Go module caching.',
    default_steps: ['actions/checkout@v4', 'actions/setup-go@v5', 'go vet', 'go test -race ./...'],
  },
  {
    id: 'rust',
    name: 'Rust',
    category: 'Systems & Cloud',
    trigger_files: ['Cargo.toml', 'Cargo.lock'],
    cache_strategy: 'Swatinem/rust-cache@v2',
    sample_repo: 'https://github.com/rust-lang/ripgrep',
    description:
      'Formats with cargo fmt, checks with clippy, and runs cargo test with Cargo target caching.',
    default_steps: ['actions/checkout@v4', 'rust-toolchain', 'rust-cache@v2', 'fmt, clippy & test'],
  },
  {
    id: 'dotnet',
    name: '.NET / C#',
    category: 'Enterprise',
    trigger_files: ['*.sln', '*.csproj', 'global.json'],
    cache_strategy: 'NuGet packages cache',
    sample_repo: 'https://github.com/dotnet/aspnetcore',
    description:
      'Sets up .NET 8 SDK, restores NuGet packages, builds in Release, and runs dotnet test.',
    default_steps: ['actions/checkout@v4', 'actions/setup-dotnet@v4', 'dotnet build', 'dotnet test'],
  },
  {
    id: 'ruby',
    name: 'Ruby / Rails',
    category: 'Web',
    trigger_files: ['Gemfile', 'Gemfile.lock', 'Rakefile'],
    cache_strategy: 'ruby/setup-ruby bundler-cache',
    sample_repo: 'https://github.com/rails/rails',
    description:
      'Configures Ruby with automatic Bundler caching, RuboCop style check, and test suite.',
    default_steps: ['actions/checkout@v4', 'ruby/setup-ruby@v1', 'RuboCop', 'Run Tests'],
  },
  {
    id: 'php',
    name: 'PHP / Laravel',
    category: 'Web',
    trigger_files: ['composer.json', 'composer.lock', 'artisan'],
    cache_strategy: 'Composer cache directory',
    sample_repo: 'https://github.com/laravel/framework',
    description:
      'Configures PHP 8.3 via shivammathur/setup-php, installs Composer deps, and runs PHPUnit.',
    default_steps: ['actions/checkout@v4', 'setup-php@v2', 'composer install', 'phpunit'],
  },
  {
    id: 'terraform',
    name: 'Terraform / IaC',
    category: 'Infrastructure',
    trigger_files: ['main.tf', 'variables.tf', 'versions.tf'],
    cache_strategy: 'Terraform plugin cache',
    sample_repo: 'https://github.com/hashicorp/terraform',
    description:
      'Validates infrastructure code with terraform fmt -check, init -backend=false, and validate.',
    default_steps: ['actions/checkout@v4', 'setup-terraform@v3', 'fmt & init', 'terraform validate'],
  },
  {
    id: 'docker',
    name: 'Docker / Container',
    category: 'Containers',
    trigger_files: ['Dockerfile', 'compose.yaml', 'docker-compose.yml'],
    cache_strategy: 'GitHub Actions Buildx GHA cache',
    sample_repo: 'https://github.com/docker/awesome-compose',
    description:
      'Sets up QEMU & Docker Buildx and builds multi-layer images with GHA layer caching.',
    default_steps: ['actions/checkout@v4', 'setup-buildx@v3', 'build-push-action@v6', 'Image Check'],
  },
]
