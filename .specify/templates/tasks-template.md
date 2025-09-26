# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)

```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **React web app**: `src/components/`, `src/hooks/`, `src/services/`, `tests/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume React project - adjust based on plan.md structure

## Phase 3.1: Setup

- [ ] T001 Create React project structure per implementation plan
- [ ] T002 Initialize React project with TypeScript and required dependencies
- [ ] T003 [P] Configure ESLint, Prettier, and development tools

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

- [ ] T004 [P] Component test for UserProfile in tests/components/UserProfile.test.tsx
- [ ] T005 [P] Hook test for useLocalStorage in tests/hooks/useLocalStorage.test.ts
- [ ] T006 [P] Integration test user data flow in tests/integration/user-flow.test.tsx
- [ ] T007 [P] Service test for localStorage operations in tests/services/userService.test.ts

## Phase 3.3: Core Implementation (ONLY after tests are failing)

- [ ] T008 [P] User type definitions in src/types/User.ts
- [ ] T009 [P] useLocalStorage hook in src/hooks/useLocalStorage.ts
- [ ] T010 [P] UserService for data operations in src/services/userService.ts
- [ ] T011 UserProfile component in src/components/UserProfile.tsx
- [ ] T012 User form component in src/components/UserForm.tsx
- [ ] T013 Data validation utilities in src/utils/validation.ts
- [ ] T014 Error handling and user feedback components

## Phase 3.4: Integration

- [ ] T015 Connect components to localStorage service
- [ ] T016 Error boundary implementation
- [ ] T017 Loading states and user feedback
- [ ] T018 Responsive design and accessibility features

## Phase 3.5: Polish

- [ ] T019 [P] Unit tests for validation utilities in tests/unit/validation.test.ts
- [ ] T020 Performance optimization and bundle analysis
- [ ] T021 [P] Update README.md with setup instructions
- [ ] T022 Remove code duplication and optimize
- [ ] T023 Run accessibility and usability testing

## Dependencies

- Tests (T004-T007) before implementation (T008-T014)
- T008 blocks T009, T015
- T016 blocks T018
- Implementation before polish (T019-T023)

## Parallel Example

```
# Launch T004-T007 together:
Task: "Contract test POST /api/users in tests/contract/test_users_post.py"
Task: "Contract test GET /api/users/{id} in tests/contract/test_users_get.py"
Task: "Integration test registration in tests/integration/test_registration.py"
Task: "Integration test auth in tests/integration/test_auth.py"
```

## Notes

- [P] tasks = different files, no dependencies
- Verify tests fail before implementing
- Commit after each task
- Avoid: vague tasks, same file conflicts

## Task Generation Rules

_Applied during main() execution_

1. **From Contracts**:
   - Each contract file → contract test task [P]
   - Each endpoint → implementation task
2. **From Data Model**:
   - Each entity → model creation task [P]
   - Relationships → service layer tasks
3. **From User Stories**:

   - Each story → integration test [P]
   - Quickstart scenarios → validation tasks

4. **Ordering**:
   - Setup → Tests → Models → Services → Endpoints → Polish
   - Dependencies block parallel execution

## Validation Checklist

_GATE: Checked by main() before returning_

- [ ] All contracts have corresponding tests
- [ ] All entities have model tasks
- [ ] All tests come before implementation
- [ ] Parallel tasks truly independent
- [ ] Each task specifies exact file path
- [ ] No task modifies same file as another [P] task
