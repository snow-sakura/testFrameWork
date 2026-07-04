<h1 align="center"><project-name></h1>

<p align="center"><one-line description of the application></p>

<p align="center">
  <a href="https://github.com/<owner>/<repo>/actions"><img src="https://github.com/<owner>/<repo>/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License"></a>
</p>

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Project Structure](#project-structure)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [License](#license)

## Overview

<2-3 sentences: what the app does, who uses it, the core value.>

## Features

- <user-facing capability>
- <user-facing capability>

## Tech Stack

<Derived from dependencies / Dockerfile / config. e.g. Next.js, PostgreSQL, Redis.>

## Prerequisites

- <Runtime> >= <version> (from `.nvmrc` / `.python-version`)
- <Service> (e.g. PostgreSQL 15, Docker)

## Getting Started

```bash
git clone https://github.com/<owner>/<repo>.git
cd <repo>
<install command>          # e.g. pnpm install
cp .env.example .env       # then fill in required values
<dev command>              # e.g. pnpm dev
```

The app runs at <http://localhost:3000> (or the port from config).

## Configuration

Environment variables (see `.env.example`):

| Variable | Required | Description |
|----------|----------|-------------|
| `<NAME>` | yes | <description> |
| `<NAME>` | no | <description; note default> |

## Project Structure

```
<repo>/
├── src/            # <purpose>
├── <dir>/          # <purpose>
└── <dir>/          # <purpose>
```

## Scripts

| Command | Description |
|---------|-------------|
| `<run> dev` | Start the dev server |
| `<run> build` | Production build |
| `<run> test` | Run the test suite |

## Deployment

<Derived from deploy config — Dockerfile, vercel.json, fly.toml, workflows.>

## License

<SPDX id> © <author> — see [LICENSE](LICENSE).
