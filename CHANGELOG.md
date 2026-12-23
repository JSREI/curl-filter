# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Multi-page navigation**: the app now has a hash router (`src/router/routes.ts`, `useHashRoute`) with three pages — **Home** (`#/`), **Filter** (`#/filter`) and **Agent integration** (`#/agent`) — plus a header nav (hamburger menu on phones) and a shared footer. Hash routing keeps the static GitHub Pages build correct on refresh and deep links without a server rewrite, and leaves the existing `#s=` share links intact (they always land on the Filter page)
- **Home page** (`HomePage.tsx`): states the problem (a DevTools `Copy as cURL` is buried in browser headers and tracking params), a side-by-side before/after demo, three steps, the rule model (target / action / match mode / priority), where the result goes, and one-click entry into any template
- **Agent integration page** (`AgentPage.tsx`): the drawer's content promoted to a real page — Skill setup, CLI snippets, the share-link bridge and a privacy note; the Filter page's "Preview" intent carries over via a one-shot session flag
- Clicking a template on Home persists the rules before navigating to the Filter page, so the filter opens with them already loaded
- `router` unit tests cover empty/known/unknown hashes, share-hash detection and href round-trips
- **Dark mode**: light / dark / system tri-state, follows `prefers-color-scheme` by default. A small inline script in `index.html` resolves the theme before the first paint so dark systems never flash white; the header toggle flips instantly and a right-click menu pins light, dark or system (`src/theme/`)
- All page colors moved onto CSS variables (`src/index.css`), so the custom layout follows the AntD algorithm instead of drifting in dark mode
- **Mobile rule cards** (`RuleCardList.tsx`): under 720 px the rules table renders as cards (switch, name, action/target/match-mode tags, priority bar) instead of one-letter columns; textareas also start at 7 rows on phones
- Rule stats tab rebuilt: three stat tiles plus distribution bars by target, action and match mode (`RuleStatsPanel.tsx`)
- Removed the unused Vite/React starter assets (`public/vite.svg`, `src/assets/react.svg`)
- Proper `public/favicon.svg` (was the Vite logo), plus page description, `color-scheme` and theme-color metas; `<html lang>` and the document title now follow the UI language

### Changed
- Main screen reworked around a paste → filter → copy flow: a first-run onboarding panel puts the five templates one click away, panels are numbered 1/2, and the result panel now opens with an at-a-glance summary
- The result summary replaces the old always-in-a-modal preview: a chip shows how many items were removed, and an expandable per-target list shows exactly which headers, params, form body fields and JSON keys were kept or dropped
- Header and copy tightened in both languages; the first visit now follows the browser language instead of always defaulting to Chinese (manual choice still wins via `localStorage`)
- Template names and descriptions are localized through i18n keys instead of displaying the Chinese strings in the English UI
- Share/comparison details moved into an **Use with an agent** drawer plus a share-link dialog instead of a "preview" button; the drawer is now the standalone Agent integration page
- `chunkSizeWarningLimit` raised to 1400 (the antd bundle is intrinsically ~1.3 MB; no manual chunk split, which previously caused a blank page)
- UI rebuilt on Ant Design 6 (was Material UI); MUI and Emotion dependencies removed
- Rule management uses a sortable table with a dropdown actions menu; priority is a bar
- Template picker browses by category with a detail panel; applying replaces all rules
- History has three views (records, search, statistics) with modal details and editing
- All strings rewritten in both English and Chinese; language switch is a segmented control
- AntD 6 deprecations cleared: static `message` replaced by the contextual `App.useApp()` instance (`useAppMessage` falls back to the static API outside `<App>`), `Alert message` → `title`, `Tag bordered={false}` → `variant="filled"`, `Steps direction` → `orientation`, `Drawer width` → `size`, and `List` (deprecated in AntD 6) replaced with plain markup in history and template panels
- Template picker uses a category `Segmented` instead of `Tabs`
- Rule label/color mapping extracted to `ruleLabels.ts` so table, cards and templates share one source
- `npm run type-check` now runs `tsc -b` and actually checks the project (was `tsc --noEmit` on a reference-only config)
- CI installs with `npm ci --ignore-scripts` and runs type-check as its own step

### Added
- **Share links** (`src/utils/shareState.ts`): a command and the current rules can be packed into the URL `#` fragment (deflate + base64url, Web-standard APIs only, never sent to a server) and decoded by the page, another device, or a local agent; the page asks before replacing locally differing rules
- **Agent Skill + CLI** (`skills/curl-filter/`): `SKILL.md`, a rules-schema reference, example rule sets, and a zero-dependency Node CLI that runs a byte-identical snapshot of the page's parser/filter engine — so offline filtering matches the page exactly. Supports `--rules`, `--template`, `--link`, `--from-link`, `--save-rules`, `--json`
- `npm run skill:sync` regenerates the skill's engine snapshot; a unit test fails if the snapshot drifts from `src/utils`
- `src/utils/curlBuilder.ts` with unit tests for rebuilding cURL commands
- Project guide page at `docs/curl-filter-guide.html`
- `server-url.txt` declaring the live GitHub Pages URL

### Fixed
- CI ran on Node 20, but the Agent Skill CLI needs Node 22.18+ (`node:module` `registerHooks` plus built-in type stripping); the workflow now pins Node 22 and the CLI suite skips itself with a clear reason on older runtimes
- The `RuleManager` deletion test failed intermittently on the 5 s default timeout; `testTimeout` is now 15 s for the antd/jsdom component tests
- Query parameters were appended twice when rebuilding the command
- `delete_all` rules emptying a JSON body or query params fell back to the original data on output
- Chrome's `-b` cookie flag was dropped by the parser; unsupported flags are now documented
- Auto-filter wrote a history entry and showed a toast on every pause while typing
- Reopening the rule dialog triggered a redundant re-filter
- Rules could not be permanently deleted (the `clear()` + `put()` save path)
- Manually split Rollup chunks made the production build render a blank page
- Vitest collected the Playwright e2e specs, so `npm run test:run` exited non-zero
- ESLint reported 108 errors across source and tests

### Added (previous work)
- Comprehensive test suite with 52+ test cases (now 63)
- Input validation with real-time feedback
- Quick start example functionality
- Keyboard shortcuts for common actions (Ctrl+Enter, Ctrl+K, Ctrl+M)
- Enhanced tooltips with keyboard shortcut hints
- Better empty state guidance with direct action buttons
- Multi-language support improvements (zh-CN, zh-TW variants)
- Comprehensive documentation (DEVELOPMENT.md, API.md)
- Enhanced GitHub Actions workflow with testing

### Improved
- User experience with better visual feedback
- Error handling and validation messages
- Code quality with ESLint fixes (reduced from 34 to 19 warnings)
- Type safety with proper TypeScript types
- Performance optimizations with proper memoization
- Accessibility with better ARIA labels and keyboard navigation

### Fixed
- MUI language selection warnings
- TypeScript compilation errors
- ESLint warnings and code quality issues
- Input validation edge cases
- Button state management and tooltips

## [1.0.0] - 2024-01-01

### Added
- Initial release of cURL Filter tool
- Core filtering functionality for headers, query parameters, form data, and JSON body
- Rule management system with CRUD operations
- History management with persistent storage
- Export/import functionality for rules
- Multi-language support (English and Chinese)
- Responsive design for desktop and mobile
- Real-time preview functionality
- Rule templates for common use cases

### Features
- **Smart Filtering**: Remove unwanted headers, query parameters, and form data
- **Configurable Rules**: Create custom filtering rules with regex patterns
- **Real-time Preview**: See filtering results as you type
- **History Management**: Keep track of your filtering history
- **Export/Import**: Save and share your filtering rules
- **Responsive Design**: Works on desktop and mobile devices

### Technical
- Built with React 19 and TypeScript
- Material-UI for consistent design
- Vite for fast development and building
- IndexedDB for client-side storage
- i18next for internationalization
- Comprehensive test coverage with Vitest

### Deployment
- GitHub Pages deployment with automated CI/CD
- Progressive Web App capabilities
- Offline functionality support

---

## Release Notes

### Version 1.0.0 - Initial Release

This is the first stable release of the cURL Filter tool. The application provides a comprehensive solution for cleaning and filtering cURL commands copied from browser developer tools.

#### Key Features:
1. **Intelligent Parsing**: Accurately parses complex cURL commands with multiple headers, data, and options
2. **Flexible Filtering**: Support for multiple filter types (delete, keep, delete_all, keep_all)
3. **Pattern Matching**: Various matching modes including exact, contains, starts_with, ends_with, and regex
4. **User-Friendly Interface**: Clean, intuitive interface with real-time feedback
5. **Persistent Storage**: Rules and history are saved locally using IndexedDB
6. **Internationalization**: Full support for English and Chinese languages

#### Technical Highlights:
- **Modern Stack**: React 19, TypeScript, Material-UI, Vite
- **Type Safety**: Comprehensive TypeScript coverage with strict configuration
- **Testing**: Extensive test suite covering core functionality
- **Performance**: Optimized with proper memoization and debouncing
- **Accessibility**: WCAG compliant with proper ARIA labels
- **PWA Ready**: Service worker support for offline functionality

#### Browser Support:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

#### Known Limitations:
- Client-side only (no server-side processing)
- Limited to cURL command format
- No support for binary data filtering

### Upgrade Guide

This is the initial release, so no upgrade is necessary.

### Breaking Changes

None for initial release.

### Migration Guide

Not applicable for initial release.

---

## Development

### Contributing

We welcome contributions! Please see our [Development Guide](DEVELOPMENT.md) for details on:
- Setting up the development environment
- Running tests
- Code style guidelines
- Submitting pull requests

### Reporting Issues

Please report issues on our [GitHub Issues](https://github.com/JSREI/curl-filter/issues) page with:
- Clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Browser and version information
- Sample cURL command (if applicable)

### Feature Requests

Feature requests are welcome! Please provide:
- Clear description of the feature
- Use case and benefits
- Proposed implementation (if any)
- Willingness to contribute

---

## Acknowledgments

- Thanks to all contributors who helped make this project possible
- Inspired by the need to clean up cURL commands from browser developer tools
- Built with love for the developer community

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.
