# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

DealHaven CRM is a React-based real estate CRM application built with modern web technologies and Supabase backend.

**Tech Stack:**
- Frontend: React 18, TypeScript, Vite
- UI: shadcn-ui components, Radix UI primitives, Tailwind CSS  
- Backend: Supabase (PostgreSQL, Auth, Functions, Storage)
- State Management: TanStack Query, React Hook Form
- Routing: React Router DOM

## Development Commands

```bash
# Install dependencies
npm i

# Start development server
npm run dev

# Build for production
npm run build

# Build for development
npm run build:dev

# Lint code
npm run lint

# Preview production build
npm run preview

# Testing
npm run test                  # Run tests with Vitest
npm run test:ui               # Run tests with UI
npm run test:coverage         # Run tests with coverage
npm run test:integration      # Run integration tests

# Load Testing
npm run load-test             # Basic load test
npm run load-test:smoke       # Smoke test
npm run load-test:api         # API load test  
npm run load-test:stress      # Stress test
```

## Architecture

**Frontend Structure:**
- `src/pages/` - Main application pages and route components
- `src/pages/app/` - Protected app pages (Deals, Clients, Properties, etc.)
- `src/components/ui/` - Reusable shadcn-ui components
- `src/components/primitives/` - Custom business logic components
- `src/layouts/AppShell.tsx` - Main app layout with sidebar and header
- `src/hooks/` - Custom React hooks including useAuth
- `src/integrations/supabase/` - Supabase client and type definitions

**Backend Structure:**
- `supabase/functions/` - Edge functions (email, SMS, calendar sync, webhooks, document signing)
- `supabase/migrations/` - Database schema migrations
- `supabase/config.toml` - Local Supabase configuration

**Authentication:**
- Uses Supabase Auth with session management
- AuthProvider context wraps the app
- ProtectedRoute component guards authenticated pages
- RoleGuard component for role-based access control

**Key Patterns:**
- Route-based code splitting with React Router
- Component composition with shadcn-ui primitives  
- Server state management with TanStack Query
- Form handling with React Hook Form + Zod validation
- SEO components for metadata management
- Testing with Vitest framework
- Load testing capabilities for performance validation
- Virtual scrolling for large data sets (@tanstack/react-virtual)

## Important Files

- `src/integrations/supabase/types.ts` - Auto-generated TypeScript types from Supabase schema
- `src/layouts/AppShell.tsx` - Main application shell with navigation
- `src/hooks/useAuth.tsx` - Authentication state management
- `components.json` - shadcn-ui configuration with path aliases
- `supabase/config.toml` - Local development configuration
- `vite.config.ts` - Vite configuration with path aliases and dev server on port 8080
- `scripts/load-test.js` - Load testing scripts for performance validation

## Supabase Integration

Local development uses Supabase CLI with these default ports:
- API: 54321
- Database: 54322  
- Studio: 54323
- Storage: 54327
- Auth: 54328
- Inbucket (email testing): 54324
- SMTP: 54325
- POP3: 54326

**Edge Functions:**
- JWT verification enabled for: send-email, send-sms, calendar-sync, document-signing
- JWT verification disabled for: webhook-handler


7 Claude Code Rules:-
1. First think through the problem, read the codebase for relevant files, and write a plan to tasks/todo.md.
2. The plan should have a list of todo items that you can check off as you complete them
3. Before you begin working, check in with me and I will verify the plan.
4. Then, begin working on the todo items, marking them as complete as you go.
5. Please every step of the way just give me a high level explanation of what changes you made
6. Make every task and code change you do as simple as possible. We want to avoid making any massive or complex changes. Every change should impact as little code as possible. Everything is about simplicity.
7. Finally, add a review section to the [todo.md](http://todo.md/​) file with a summary of the changes you made and any other relevant information.


## Development Notes

- Development server runs on port 8080 (configured in vite.config.ts)
- Path aliases configured: `@/components`, `@/lib`, `@/hooks`, `@/utils`
- Uses React SWC plugin for fast refresh
- Component tagging enabled in development mode via lovable-tagger
- Comprehensive testing suite with Vitest including integration and load testing