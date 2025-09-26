<!--
Sync Impact Report:
Version change: [NEW] → 1.0.0
Initial constitution creation for React Web App project
Principles established:
- I. Component-First Architecture (React components, TypeScript, clear props interfaces)
- II. LocalStorage Data Contract (localStorage as single source of truth, TypeScript schemas)
- III. Test-First Development (TDD with React Testing Library and Jest)
- IV. User Experience Consistency (responsive design, accessibility, error boundaries)
- V. Performance & Accessibility (bundle monitoring, Core Web Vitals, ARIA compliance)
Added sections:
- Development Standards (TypeScript, ESLint/Prettier, component patterns)
- Quality Gates (automated testing, accessibility audits, performance budgets)
Templates requiring updates:
✅ plan-template.md - Updated constitution check and React project structure
✅ tasks-template.md - Updated for React development workflow and components
⚠ spec-template.md - Validated, no changes needed (frontend-agnostic)
⚠ commands/*.md - Not examined, may contain outdated references
Follow-up TODOs: Review command templates for React-specific guidance
-->

# Spec-Kit Demo React App Constitution

## Core Principles

### I. Component-First Architecture

Every feature starts as a reusable React component; Components must be self-contained with clear props interface, independently testable, and documented with TypeScript; Pure components preferred over stateful components; Clear separation between presentation and business logic; No direct DOM manipulation outside React patterns.

**Rationale**: Component-first ensures reusability, maintainability, and testability in React applications while preventing technical debt.

### II. LocalStorage Data Contract (NON-NEGOTIABLE)

All persistent data MUST use localStorage as the single source of truth; Data schemas MUST be defined with TypeScript interfaces; All data operations MUST include validation and error handling; Data migrations MUST be handled for schema changes; No external API dependencies for core functionality.

**Rationale**: LocalStorage requirement eliminates backend complexity while ensuring data persistence and offline capability.

### III. Test-First Development (NON-NEGOTIABLE)

TDD mandatory: Tests written → User approved → Tests fail → Then implement; Red-Green-Refactor cycle strictly enforced; React Testing Library for component tests; Jest for unit tests; Every user interaction must have corresponding test coverage.

**Rationale**: Test-first ensures reliability and prevents regression in user-facing React applications.

### IV. User Experience Consistency

All components MUST follow consistent design patterns and interaction behaviors; Responsive design mandatory for mobile and desktop; Loading states and error boundaries required for all async operations; Accessibility (WCAG 2.1 AA) compliance mandatory; User feedback for all actions.

**Rationale**: Consistent UX ensures professional quality and accessibility for all users.

### V. Performance & Accessibility

Components MUST use React best practices (memoization, lazy loading); Bundle size monitoring with alerts for excessive growth; Core Web Vitals targets: LCP < 2.5s, FID < 100ms, CLS < 0.1; ARIA labels and semantic HTML required; Keyboard navigation support mandatory.

**Rationale**: Performance and accessibility are non-negotiable for modern web applications.

## Development Standards

React applications require strict adherence to modern development practices: TypeScript MUST be used for all source code with strict mode enabled; ESLint and Prettier MUST be configured and enforced; Component prop validation through TypeScript interfaces; CSS-in-JS or CSS Modules for styling isolation; No inline styles except for dynamic values.

## Quality Gates

All code changes require automated testing validation and accessibility audit; Performance budget enforcement prevents bundle bloat; Type checking must pass without errors or warnings; All components must have stories in Storybook (if applicable); Manual testing checklist completion for user-facing changes.

## Governance

This constitution supersedes all other development practices; Any amendments require architectural review and team approval; All pull requests must verify constitutional compliance; Complexity increases must be justified against user value; Use agent-specific guidance files for runtime development assistance.

**Version**: 1.0.0 | **Ratified**: 2025-09-24 | **Last Amended**: 2025-09-24
