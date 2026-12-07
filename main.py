import asyncio
import json
import os
import re
import urllib.error
import urllib.request
from typing import Any, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="PipelineGenie API", version="2.1.0")

# Allow the React frontend to communicate with this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RepoRequest(BaseModel):
    url: str
    branch: Optional[str] = None
    runner: str = "ubuntu-latest"
    include_cache: bool = True
    include_docker: Optional[bool] = None
    include_security_scan: bool = False
    stack_override: Optional[str] = None


class GenerateRequest(BaseModel):
    stack_id: str
    repo_name: str = "owner/project"
    branch: str = "main"
    runner: str = "ubuntu-latest"
    include_cache: bool = True
    include_docker: bool = False
    include_security_scan: bool = False


STACK_CATALOG: list[dict[str, Any]] = [
    {
        "id": "node",
        "name": "Node.js / TypeScript",
        "category": "JavaScript",
        "trigger_files": ["package.json", "tsconfig.json", "pnpm-lock.yaml", "yarn.lock"],
        "cache_strategy": "npm / pnpm / yarn lockfile caching",
        "sample_repo": "https://github.com/facebook/react",
        "description": "Auto-detects npm, pnpm, yarn, or bun and wires lint, build, and test scripts from package.json.",
        "default_steps": ["actions/checkout@v4", "actions/setup-node@v4", "Install & Build", "Run Tests"],
    },
    {
        "id": "python",
        "name": "Python",
        "category": "Backend & ML",
        "trigger_files": ["pyproject.toml", "requirements.txt", "uv.lock", "poetry.lock", "Pipfile"],
        "cache_strategy": "pip / uv / poetry dependency cache",
        "sample_repo": "https://github.com/pallets/flask",
        "description": "Supports pip, Poetry, and uv with Ruff/Flake8 linting and Pytest test execution.",
        "default_steps": ["actions/checkout@v4", "actions/setup-python@v5", "Install Deps", "Lint & Pytest"],
    },
    {
        "id": "java-maven",
        "name": "Java (Maven)",
        "category": "JVM",
        "trigger_files": ["pom.xml"],
        "cache_strategy": "Maven local repository (~/.m2) cache",
        "sample_repo": "https://github.com/spring-projects/spring-boot",
        "description": "Configures Eclipse Temurin JDK 21 with Maven dependency caching and Surefire artifact uploads.",
        "default_steps": ["actions/checkout@v4", "actions/setup-java@v4", "mvn package", "Upload Reports"],
    },
    {
        "id": "java-gradle",
        "name": "Java / Kotlin (Gradle)",
        "category": "JVM",
        "trigger_files": ["build.gradle", "build.gradle.kts", "settings.gradle"],
        "cache_strategy": "gradle/actions/setup-gradle cache",
        "sample_repo": "https://github.com/spring-projects/spring-framework",
        "description": "Uses official gradle/actions/setup-gradle with JDK 21 and build artifact verification.",
        "default_steps": ["actions/checkout@v4", "actions/setup-java@v4", "setup-gradle@v4", "./gradlew check"],
    },
    {
        "id": "go",
        "name": "Go",
        "category": "Systems & Cloud",
        "trigger_files": ["go.mod", "go.sum"],
        "cache_strategy": "actions/setup-go module cache",
        "sample_repo": "https://github.com/gin-gonic/gin",
        "description": "Runs go vet, race-enabled go test, and binary compilation with Go module caching.",
        "default_steps": ["actions/checkout@v4", "actions/setup-go@v5", "go vet", "go test -race ./..."],
    },
    {
        "id": "rust",
        "name": "Rust",
        "category": "Systems & Cloud",
        "trigger_files": ["Cargo.toml", "Cargo.lock"],
        "cache_strategy": "Swatinem/rust-cache@v2",
        "sample_repo": "https://github.com/rust-lang/ripgrep",
        "description": "Formats with cargo fmt, checks with clippy, and runs cargo test with Cargo target caching.",
        "default_steps": ["actions/checkout@v4", "rust-toolchain", "rust-cache@v2", "fmt, clippy & test"],
    },
    {
        "id": "dotnet",
        "name": ".NET / C#",
        "category": "Enterprise",
        "trigger_files": ["*.sln", "*.csproj", "global.json"],
        "cache_strategy": "NuGet packages cache",
        "sample_repo": "https://github.com/dotnet/aspnetcore",
        "description": "Sets up .NET 8 SDK, restores NuGet packages, builds in Release, and runs dotnet test.",
        "default_steps": ["actions/checkout@v4", "actions/setup-dotnet@v4", "dotnet build", "dotnet test"],
    },
    {
        "id": "ruby",
        "name": "Ruby / Rails",
        "category": "Web",
        "trigger_files": ["Gemfile", "Gemfile.lock", "Rakefile"],
        "cache_strategy": "ruby/setup-ruby bundler-cache",
        "sample_repo": "https://github.com/rails/rails",
        "description": "Configures Ruby with automatic Bundler caching, RuboCop style check, and test suite.",
        "default_steps": ["actions/checkout@v4", "ruby/setup-ruby@v1", "RuboCop", "Run Tests"],
    },
    {
        "id": "php",
        "name": "PHP / Laravel",
        "category": "Web",
        "trigger_files": ["composer.json", "composer.lock", "artisan"],
        "cache_strategy": "Composer cache directory",
        "sample_repo": "https://github.com/laravel/framework",
        "description": "Configures PHP 8.3 via shivammathur/setup-php, installs Composer deps, and runs PHPUnit.",
        "default_steps": ["actions/checkout@v4", "setup-php@v2", "composer install", "phpunit"],
    },
    {
        "id": "terraform",
        "name": "Terraform / IaC",
        "category": "Infrastructure",
        "trigger_files": ["main.tf", "variables.tf", "versions.tf"],
        "cache_strategy": "Terraform plugin cache",
        "sample_repo": "https://github.com/hashicorp/terraform",
        "description": "Validates infrastructure code with terraform fmt -check, init -backend=false, and validate.",
        "default_steps": ["actions/checkout@v4", "setup-terraform@v3", "fmt & init", "terraform validate"],
    },
    {
        "id": "docker",
        "name": "Docker / Container",
        "category": "Containers",
        "trigger_files": ["Dockerfile", "compose.yaml", "docker-compose.yml"],
        "cache_strategy": "GitHub Actions Buildx GHA cache",
        "sample_repo": "https://github.com/docker/awesome-compose",
        "description": "Sets up QEMU & Docker Buildx and builds multi-layer images with GHA layer caching.",
        "default_steps": ["actions/checkout@v4", "setup-buildx@v3", "build-push-action@v6", "Image Check"],
    },
]

STACK_BY_ID = {item["id"]: item for item in STACK_CATALOG}

GITHUB_URL_PATTERN = re.compile(
    r"^(?:https?://(?:www\.)?github\.com/)?([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git|/.*)?$"
)


def parse_github_url(raw_url: str) -> Optional[tuple[str, str]]:
    """Extract (owner, repo) from a GitHub URL or owner/repo string."""
    cleaned = raw_url.strip().rstrip("/")
    match = GITHUB_URL_PATTERN.match(cleaned)
    if not match:
        return None
    return match.group(1), match.group(2)


def _github_get_json(url: str) -> Any:
    """Perform a synchronous GitHub API GET request with optional bearer token."""
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "PipelineGenie-CI-Analyzer/2.1",
    }
    token = os.getenv("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=5) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _fetch_raw_json(owner: str, repo: str, branch: str, path: str) -> Optional[dict[str, Any]]:
    """Fetch and parse a small JSON file like package.json from raw.githubusercontent.com."""
    raw_url = f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}"
    req = urllib.request.Request(raw_url, headers={"User-Agent": "PipelineGenie-CI-Analyzer/2.1"})
    try:
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data if isinstance(data, dict) else None
    except Exception:
        return None


def inspect_github_repo(owner: str, repo: str) -> dict[str, Any]:
    """Query GitHub API for repo metadata, root files, and package.json scripts."""
    repo_meta = _github_get_json(f"https://api.github.com/repos/{owner}/{repo}")
    default_branch = repo_meta.get("default_branch") or "main"
    primary_language = repo_meta.get("language") or ""
    description = repo_meta.get("description") or ""

    contents = _github_get_json(f"https://api.github.com/repos/{owner}/{repo}/contents")
    root_files: list[str] = []
    if isinstance(contents, list):
        root_files = [item.get("name", "") for item in contents if isinstance(item, dict) and item.get("name")]

    package_scripts: dict[str, str] = {}
    if "package.json" in root_files:
        pkg_data = _fetch_raw_json(owner, repo, default_branch, "package.json")
        if pkg_data and isinstance(pkg_data.get("scripts"), dict):
            package_scripts = {
                str(k): str(v) for k, v in pkg_data["scripts"].items()
            }

    return {
        "default_branch": default_branch,
        "primary_language": primary_language,
        "description": description,
        "root_files": root_files,
        "package_scripts": package_scripts,
    }


def detect_stack_from_inspection(
    root_files: list[str],
    primary_language: str,
    raw_url: str,
) -> tuple[str, list[str], str]:
    """Infer stack_id, matched files, and package manager from repo files or heuristics."""
    lower_map = {f.lower(): f for f in root_files}
    matched: list[str] = []
    pkg_manager = "npm"

    def has_any(*names: str) -> list[str]:
        found = [lower_map[n.lower()] for n in names if n.lower() in lower_map]
        return found

    if found := has_any("Cargo.toml", "Cargo.lock"):
        return "rust", found, pkg_manager
    if found := has_any("go.mod", "go.sum"):
        return "go", found, pkg_manager
    if found := has_any("pom.xml"):
        return "java-maven", found, pkg_manager
    if found := has_any("build.gradle", "build.gradle.kts", "settings.gradle", "settings.gradle.kts"):
        return "java-gradle", found, pkg_manager
    if found := has_any("pyproject.toml", "requirements.txt", "uv.lock", "poetry.lock", "Pipfile", "setup.py"):
        if "uv.lock" in lower_map:
            pkg_manager = "uv"
        elif "poetry.lock" in lower_map:
            pkg_manager = "poetry"
        else:
            pkg_manager = "pip"
        return "python", found, pkg_manager
    if found := has_any("package.json", "tsconfig.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb"):
        if "pnpm-lock.yaml" in lower_map:
            pkg_manager = "pnpm"
        elif "yarn.lock" in lower_map:
            pkg_manager = "yarn"
        elif "bun.lockb" in lower_map or "bun.lock" in lower_map:
            pkg_manager = "bun"
        else:
            pkg_manager = "npm"
        return "node", found, pkg_manager

    dotnet_files = [f for f in root_files if f.lower().endswith((".sln", ".csproj", ".fsproj"))]
    if dotnet_files:
        return "dotnet", dotnet_files[:3], pkg_manager

    if found := has_any("Gemfile", "Gemfile.lock", "Rakefile"):
        return "ruby", found, pkg_manager
    if found := has_any("composer.json", "composer.lock", "artisan"):
        return "php", found, pkg_manager

    tf_files = [f for f in root_files if f.lower().endswith(".tf")]
    if tf_files:
        return "terraform", tf_files[:3], pkg_manager

    if found := has_any("Dockerfile", "compose.yaml", "docker-compose.yml"):
        return "docker", found, pkg_manager

    # Language metadata fallback from GitHub API
    lang = primary_language.lower()
    lang_map = {
        "python": "python",
        "typescript": "node",
        "javascript": "node",
        "java": "java-maven",
        "kotlin": "java-gradle",
        "go": "go",
        "rust": "rust",
        "c#": "dotnet",
        "ruby": "ruby",
        "php": "php",
        "hcl": "terraform",
        "dockerfile": "docker",
    }
    if lang in lang_map:
        return lang_map[lang], matched, pkg_manager

    # URL keyword fallback when API is unreachable
    url_lower = raw_url.lower()
    keyword_rules = [
        (("rust", "cargo", "ripgrep", "tokio", "tauri"), "rust"),
        (("golang", "/go", "gin", "fiber", "kubernetes"), "go"),
        (("gradle", "kotlin"), "java-gradle"),
        (("java", "spring", "maven"), "java-maven"),
        (("python", "django", "flask", "fastapi", "pytorch", "pytest"), "python"),
        (("dotnet", "aspnet", "csharp", "blazor"), "dotnet"),
        (("rails", "ruby", "jekyll"), "ruby"),
        (("laravel", "php", "symfony"), "php"),
        (("terraform", "opentofu", "iac"), "terraform"),
        (("docker", "compose"), "docker"),
    ]
    for keywords, stack_id in keyword_rules:
        if any(kw in url_lower for kw in keywords):
            return stack_id, matched, pkg_manager

    return "node", matched, pkg_manager


def _build_node_steps(
    pkg_manager: str,
    include_cache: bool,
    scripts: dict[str, str],
) -> tuple[list[str], list[dict[str, str]]]:
    """Generate setup, install, lint, build, and test steps for Node.js/TS."""
    steps: list[str] = []
    stages: list[dict[str, str]] = [{"name": "Checkout", "detail": "actions/checkout@v4"}]

    if pkg_manager == "pnpm":
        steps.extend([
            "      - name: Setup pnpm",
            "        uses: pnpm/action-setup@v4",
            "        with:",
            "          version: 9",
        ])
    elif pkg_manager == "bun":
        steps.extend([
            "      - name: Setup Bun",
            "        uses: oven-sh/setup-bun@v2",
        ])

    if pkg_manager != "bun":
        cache_line = f"          cache: '{pkg_manager}'" if include_cache else ""
        steps.extend([
            "      - name: Setup Node.js 22",
            "        uses: actions/setup-node@v4",
            "        with:",
            "          node-version: '22'",
        ])
        if cache_line:
            steps.append(cache_line)
        stages.append({"name": "Setup Runtime", "detail": f"Node 22 ({pkg_manager})"})
    else:
        stages.append({"name": "Setup Runtime", "detail": "Bun latest"})

    install_cmd = {
        "pnpm": "pnpm install --frozen-lockfile",
        "yarn": "yarn install --frozen-lockfile",
        "bun": "bun install --frozen-lockfile",
        "npm": "npm ci || npm install",
    }[pkg_manager]
    run_prefix = {
        "pnpm": "pnpm run",
        "yarn": "yarn",
        "bun": "bun run",
        "npm": "npm run",
    }[pkg_manager]

    steps.extend([
        "      - name: Install dependencies",
        f"        run: {install_cmd}",
    ])
    stages.append({"name": "Install", "detail": install_cmd})

    if "lint" in scripts:
        steps.extend([
            "      - name: Lint",
            f"        run: {run_prefix} lint",
        ])
        stages.append({"name": "Lint", "detail": f"{run_prefix} lint"})

    if "build" in scripts or not scripts:
        cmd = f"{run_prefix} build" if "build" in scripts else f"{run_prefix} build --if-present"
        steps.extend([
            "      - name: Build",
            f"        run: {cmd}",
        ])
        stages.append({"name": "Build", "detail": cmd})

    if "test" in scripts or not scripts:
        cmd = f"{run_prefix} test" if "test" in scripts else f"{run_prefix} test --if-present"
        steps.extend([
            "      - name: Test",
            f"        run: {cmd}",
        ])
        stages.append({"name": "Test", "detail": cmd})

    return steps, stages


def _build_stack_steps(
    stack_id: str,
    pkg_manager: str,
    include_cache: bool,
    package_scripts: dict[str, str],
) -> tuple[list[str], list[dict[str, str]]]:
    """Build workflow steps and stage summary for the resolved stack."""
    if stack_id == "node":
        return _build_node_steps(pkg_manager, include_cache, package_scripts)

    if stack_id == "python":
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup Python", "detail": f"3.12 ({pkg_manager})"},
            {"name": "Lint", "detail": "ruff / flake8"},
            {"name": "Test", "detail": "pytest"},
        ]
        if pkg_manager == "uv":
            steps = [
                "      - name: Install uv",
                "        uses: astral-sh/setup-uv@v5",
                f"        with:\n          enable-cache: {'true' if include_cache else 'false'}" if include_cache else "",
                "      - name: Set up Python 3.12",
                "        run: uv python install 3.12",
                "      - name: Sync dependencies",
                "        run: uv sync --all-extras --dev",
                "      - name: Lint & Test",
                "        run: |\n          uv run ruff check .\n          uv run pytest",
            ]
            return [s for s in steps if s], stages

        cache_block = "          cache: 'pip'\n" if include_cache else ""
        install_cmd = (
            "poetry install --no-interaction"
            if pkg_manager == "poetry"
            else "python -m pip install --upgrade pip\n          pip install pytest ruff\n          if [ -f requirements.txt ]; then pip install -r requirements.txt; fi\n          if [ -f pyproject.toml ]; then pip install -e .; fi"
        )
        run_prefix = "poetry run " if pkg_manager == "poetry" else ""
        steps = [
            "      - name: Set up Python 3.12",
            "        uses: actions/setup-python@v5",
            "        with:",
            "          python-version: '3.12'",
            *([cache_block.rstrip("\n")] if cache_block else []),
            "      - name: Install dependencies",
            f"        run: |\n          {install_cmd}",
            "      - name: Lint with Ruff",
            f"        run: {run_prefix}ruff check . || true",
            "      - name: Run Tests",
            f"        run: {run_prefix}pytest",
        ]
        return steps, stages

    if stack_id == "java-maven":
        steps = [
            "      - name: Set up JDK 21",
            "        uses: actions/setup-java@v4",
            "        with:",
            "          java-version: '21'",
            "          distribution: 'temurin'",
            *(["          cache: 'maven'"] if include_cache else []),
            "      - name: Build and Test with Maven",
            "        run: mvn -B verify --file pom.xml",
            "      - name: Upload Test Reports",
            "        uses: actions/upload-artifact@v4",
            "        if: always()",
            "        with:",
            "          name: surefire-reports",
            "          path: target/surefire-reports/",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup JDK 21", "detail": "Temurin + Maven cache"},
            {"name": "Build & Verify", "detail": "mvn -B verify"},
            {"name": "Artifacts", "detail": "surefire-reports"},
        ]
        return steps, stages

    if stack_id == "java-gradle":
        steps = [
            "      - name: Set up JDK 21",
            "        uses: actions/setup-java@v4",
            "        with:",
            "          java-version: '21'",
            "          distribution: 'temurin'",
            *(["      - name: Setup Gradle", "        uses: gradle/actions/setup-gradle@v4"] if include_cache else []),
            "      - name: Build & Check with Gradle",
            "        run: ./gradlew check --no-daemon",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup JDK 21", "detail": "Temurin + Gradle"},
            {"name": "Verify", "detail": "./gradlew check"},
        ]
        return steps, stages

    if stack_id == "go":
        steps = [
            "      - name: Set up Go",
            "        uses: actions/setup-go@v5",
            "        with:",
            "          go-version-file: 'go.mod'",
            f"          cache: {'true' if include_cache else 'false'}",
            "      - name: Vet",
            "        run: go vet ./...",
            "      - name: Test",
            "        run: go test -v -race ./...",
            "      - name: Build",
            "        run: go build ./...",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup Go", "detail": "go.mod version"},
            {"name": "Vet & Test", "detail": "go test -race ./..."},
            {"name": "Build", "detail": "go build ./..."},
        ]
        return steps, stages

    if stack_id == "rust":
        steps = [
            "      - name: Install Rust toolchain",
            "        uses: dtolnay/rust-toolchain@stable",
            "        with:",
            "          components: rustfmt, clippy",
            *(["      - name: Rust Cache", "        uses: Swatinem/rust-cache@v2"] if include_cache else []),
            "      - name: Check formatting",
            "        run: cargo fmt --all -- --check",
            "      - name: Clippy lints",
            "        run: cargo clippy --all-targets -- -D warnings",
            "      - name: Run Tests",
            "        run: cargo test --all-features",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Rust Toolchain", "detail": "stable + clippy"},
            {"name": "Lint", "detail": "fmt + clippy"},
            {"name": "Test", "detail": "cargo test"},
        ]
        return steps, stages

    if stack_id == "dotnet":
        steps = [
            "      - name: Setup .NET 8",
            "        uses: actions/setup-dotnet@v4",
            "        with:",
            "          dotnet-version: '8.0.x'",
            *(["          cache: true"] if include_cache else []),
            "      - name: Restore dependencies",
            "        run: dotnet restore",
            "      - name: Build",
            "        run: dotnet build --no-restore --configuration Release",
            "      - name: Test",
            "        run: dotnet test --no-build --configuration Release --verbosity normal",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup .NET 8", "detail": "NuGet restore"},
            {"name": "Build", "detail": "Release config"},
            {"name": "Test", "detail": "dotnet test"},
        ]
        return steps, stages

    if stack_id == "ruby":
        steps = [
            "      - name: Set up Ruby",
            "        uses: ruby/setup-ruby@v1",
            "        with:",
            "          ruby-version: '3.3'",
            f"          bundler-cache: {'true' if include_cache else 'false'}",
            "      - name: Run RuboCop",
            "        run: bundle exec rubocop || true",
            "      - name: Run Tests",
            "        run: bundle exec rake test || bundle exec rspec",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup Ruby 3.3", "detail": "Bundler cache"},
            {"name": "Lint & Test", "detail": "rubocop + rspec/rake"},
        ]
        return steps, stages

    if stack_id == "php":
        steps = [
            "      - name: Setup PHP 8.3",
            "        uses: shivammathur/setup-php@v2",
            "        with:",
            "          php-version: '8.3'",
            "          coverage: none",
            "      - name: Install Composer dependencies",
            "        run: composer install --prefer-dist --no-progress",
            "      - name: Run PHPUnit",
            "        run: vendor/bin/phpunit",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup PHP 8.3", "detail": "Composer install"},
            {"name": "Test", "detail": "phpunit"},
        ]
        return steps, stages

    if stack_id == "terraform":
        steps = [
            "      - name: Setup Terraform",
            "        uses: hashicorp/setup-terraform@v3",
            "      - name: Terraform Format Check",
            "        run: terraform fmt -check -recursive",
            "      - name: Terraform Init",
            "        run: terraform init -backend=false",
            "      - name: Terraform Validate",
            "        run: terraform validate",
        ]
        stages = [
            {"name": "Checkout", "detail": "actions/checkout@v4"},
            {"name": "Setup Terraform", "detail": "setup-terraform@v3"},
            {"name": "Format & Validate", "detail": "fmt + validate"},
        ]
        return steps, stages

    # Docker / container fallback
    steps = [
        "      - name: Set up Docker Buildx",
        "        uses: docker/setup-buildx-action@v3",
        "      - name: Build container image",
        "        uses: docker/build-push-action@v6",
        "        with:",
        "          context: .",
        "          push: false",
        "          tags: app:ci-preview",
        *(["          cache-from: type=gha", "          cache-to: type=gha,mode=max"] if include_cache else []),
    ]
    stages = [
        {"name": "Checkout", "detail": "actions/checkout@v4"},
        {"name": "Docker Buildx", "detail": "QEMU + Buildx"},
        {"name": "Build Image", "detail": "GHA layer cache"},
    ]
    return steps, stages


def assemble_workflow_yaml(
    repo_name: str,
    stack_id: str,
    pkg_manager: str,
    branch: str,
    runner: str,
    include_cache: bool,
    include_docker: bool,
    include_security_scan: bool,
    package_scripts: Optional[dict[str, str]] = None,
) -> tuple[str, list[dict[str, str]]]:
    """Assemble a complete GitHub Actions YAML file and stage breakdown."""
    stack_info = STACK_BY_ID.get(stack_id, STACK_BY_ID["node"])
    steps, stages = _build_stack_steps(
        stack_id=stack_id,
        pkg_manager=pkg_manager,
        include_cache=include_cache,
        package_scripts=package_scripts or {},
    )

    lines = [
        f"name: {stack_info['name']} CI ({repo_name})",
        "",
        "on:",
        "  push:",
        f'    branches: [ "{branch}" ]',
        "  pull_request:",
        f'    branches: [ "{branch}" ]',
        "",
        "permissions:",
        "  contents: read",
        "",
        "jobs:",
        "  build-and-test:",
        f"    runs-on: {runner}",
        "    steps:",
        "      - name: Checkout repository",
        "        uses: actions/checkout@v4",
        *steps,
    ]

    if include_docker and stack_id != "docker":
        lines.extend([
            "",
            "  container-build:",
            "    needs: build-and-test",
            "    runs-on: ubuntu-latest",
            "    steps:",
            "      - uses: actions/checkout@v4",
            "      - name: Set up Docker Buildx",
            "        uses: docker/setup-buildx-action@v3",
            "      - name: Build Docker image",
            "        uses: docker/build-push-action@v6",
            "        with:",
            "          context: .",
            "          push: false",
            "          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}",
            *(["          cache-from: type=gha", "          cache-to: type=gha,mode=max"] if include_cache else []),
        ])
        stages.append({"name": "Container", "detail": "Docker Buildx"})

    if include_security_scan:
        lines.extend([
            "",
            "  security-scan:",
            "    runs-on: ubuntu-latest",
            "    steps:",
            "      - uses: actions/checkout@v4",
            "      - name: Run Trivy vulnerability scanner",
            "        uses: aquasecurity/trivy-action@0.28.0",
            "        with:",
            "          scan-type: 'fs'",
            "          scan-ref: '.'",
            "          severity: 'CRITICAL,HIGH'",
        ])
        stages.append({"name": "Security", "detail": "Trivy FS scan"})

    return "\n".join(lines) + "\n", stages


@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "service": "PipelineGenie",
        "version": "2.1.0",
        "supported_stacks": len(STACK_CATALOG),
        "github_token_configured": bool(os.getenv("GITHUB_TOKEN")),
    }


@app.get("/api/stacks")
async def list_stacks():
    return {
        "status": "success",
        "count": len(STACK_CATALOG),
        "stacks": STACK_CATALOG,
    }


@app.post("/api/analyze")
async def analyze_repository(request: RepoRequest):
    parsed = parse_github_url(request.url)
    repo_name = f"{parsed[0]}/{parsed[1]}" if parsed else request.url.strip()

    analysis_source = "heuristic_fallback"
    default_branch = request.branch or "main"
    root_files: list[str] = []
    primary_language = ""
    description = ""
    package_scripts: dict[str, str] = {}

    if parsed:
        owner, repo = parsed
        try:
            inspection = await asyncio.to_thread(inspect_github_repo, owner, repo)
            analysis_source = "github_api"
            default_branch = request.branch or inspection["default_branch"] or "main"
            root_files = inspection["root_files"]
            primary_language = inspection["primary_language"]
            description = inspection["description"]
            package_scripts = inspection["package_scripts"]
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError):
            analysis_source = "heuristic_fallback"

    detected_stack_id, matched_files, pkg_manager = detect_stack_from_inspection(
        root_files=root_files,
        primary_language=primary_language,
        raw_url=request.url,
    )
    stack_id = request.stack_override if request.stack_override in STACK_BY_ID else detected_stack_id
    stack_info = STACK_BY_ID.get(stack_id, STACK_BY_ID["node"])

    has_dockerfile = any(f.lower() == "dockerfile" for f in root_files)
    include_docker = request.include_docker if request.include_docker is not None else has_dockerfile

    workflow_yaml, stages = assemble_workflow_yaml(
        repo_name=repo_name,
        stack_id=stack_id,
        pkg_manager=pkg_manager,
        branch=default_branch,
        runner=request.runner,
        include_cache=request.include_cache,
        include_docker=include_docker,
        include_security_scan=request.include_security_scan,
        package_scripts=package_scripts,
    )

    tech_label = stack_info["name"]
    if stack_id == "node" and pkg_manager != "npm":
        tech_label = f"Node.js ({pkg_manager})"
    elif stack_id == "python" and pkg_manager != "pip":
        tech_label = f"Python ({pkg_manager})"

    source_note = (
        f"Inspected live repository ({repo_name}) via GitHub API"
        if analysis_source == "github_api"
        else f"Generated via smart heuristic detection for {repo_name}"
    )

    return {
        "status": "success",
        "stack_id": stack_id,
        "detected_technology": tech_label,
        "repo_name": repo_name,
        "default_branch": default_branch,
        "description": description,
        "analysis_source": analysis_source,
        "detected_files": matched_files,
        "stages": stages,
        "options_applied": {
            "branch": default_branch,
            "runner": request.runner,
            "include_cache": request.include_cache,
            "include_docker": include_docker,
            "include_security_scan": request.include_security_scan,
        },
        "recommended_workflow": workflow_yaml,
        "message": f"{source_note} — generated {tech_label} pipeline.",
    }


@app.post("/api/generate")
async def generate_custom_workflow(request: GenerateRequest):
    if request.stack_id not in STACK_BY_ID:
        raise HTTPException(status_code=400, detail=f"Unsupported stack_id: {request.stack_id}")

    stack_info = STACK_BY_ID[request.stack_id]
    workflow_yaml, stages = assemble_workflow_yaml(
        repo_name=request.repo_name,
        stack_id=request.stack_id,
        pkg_manager="npm" if request.stack_id == "node" else "pip",
        branch=request.branch,
        runner=request.runner,
        include_cache=request.include_cache,
        include_docker=request.include_docker,
        include_security_scan=request.include_security_scan,
    )

    return {
        "status": "success",
        "stack_id": request.stack_id,
        "detected_technology": stack_info["name"],
        "repo_name": request.repo_name,
        "default_branch": request.branch,
        "analysis_source": "template_generator",
        "detected_files": stack_info["trigger_files"],
        "stages": stages,
        "options_applied": {
            "branch": request.branch,
            "runner": request.runner,
            "include_cache": request.include_cache,
            "include_docker": request.include_docker,
            "include_security_scan": request.include_security_scan,
        },
        "recommended_workflow": workflow_yaml,
        "message": f"Generated customizable {stack_info['name']} workflow for {request.repo_name}.",
    }


# To run: uvicorn main:app --reload
