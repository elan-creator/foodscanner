# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── pantry-tracker/     # 식재료 관리 웹앱 (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## App: 식재료 관리 (Pantry Tracker)

Korean-language grocery/pantry management web app.

### Features
- **Dashboard**: Overview of all items, expiring items, categories, recent purchases, recipe suggestions. All product items are clickable and navigate to a detail page.
- **Product Detail Page** (`/products/:id`): Full detail view with category, quantity, price, purchase date, expiry status badge, barcode, memo. Includes edit/delete actions and back navigation.
- **Product Management**: CRUD for grocery items with search, category filter, expiry tracking. Product cards link to detail page.
- **Barcode Scanner**: Camera-based barcode scanning with automatic product info lookup via Open Food Facts API. If product is found, form is pre-filled with name, category, quantity, unit.
- **Recipe System**: Recipe CRUD with ingredient-based matching suggestions
- **External Recipe Search**: Search TheMealDB for recipes by name or ingredient, view details, save to local recipes
- **YouTube Integration**: Each recipe links to YouTube search for cooking videos; external recipes include YouTube video links

### Database Tables
- `products` - Grocery items with name, barcode, category, price, purchase/expiry dates, quantity, unit, memo
- `recipes` - Recipes with ingredients list, instructions, cooking time, servings

### API Endpoints
- `GET/POST /api/products` - List/create products
- `GET/PATCH/DELETE /api/products/:id` - Get/update/delete product
- `GET/POST /api/recipes` - List/create recipes
- `DELETE /api/recipes/:id` - Delete recipe
- `GET /api/recipes/suggestions` - Get recipe suggestions based on available products
- `GET /api/recipes/external/search?query=...` - Search TheMealDB recipes by name
- `GET /api/recipes/external/by-ingredient?ingredient=...` - Search TheMealDB recipes by ingredient
- `GET /api/recipes/external/:id` - Get TheMealDB recipe detail
- `GET /api/barcode/:code` - Lookup product info from Open Food Facts by barcode

### Key Libraries
- `html5-qrcode` - Barcode/QR scanning via camera
- `wouter` - Client-side routing
- `@tanstack/react-query` - Data fetching
- `lucide-react` - Icons
- `shadcn/ui` - UI components

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server with routes for health, products, and recipes.

### `artifacts/pantry-tracker` (`@workspace/pantry-tracker`)
React + Vite frontend for pantry management. Korean UI.

### `lib/db` (`@workspace/db`)
Database layer using Drizzle ORM with PostgreSQL. Schema: products, recipes.

### `lib/api-spec` (`@workspace/api-spec`)
OpenAPI 3.1 spec and Orval codegen config.

### `lib/api-zod` (`@workspace/api-zod`)
Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)
Generated React Query hooks and fetch client.

### `scripts` (`@workspace/scripts`)
Utility scripts. Run `pnpm --filter @workspace/scripts run seed` to seed sample data.

## Development

- Push DB schema: `pnpm --filter @workspace/db run push`
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Seed data: `pnpm --filter @workspace/scripts run seed`
