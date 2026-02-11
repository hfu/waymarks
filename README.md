# waymarks

Human interface to Martin’s /catalog.

## Overview

Waymarks is a minimal, static single‑page app that fetches a Martin catalog and
renders it in a human‑readable format. The focus is on practical access: copyable
TileJSON URLs and tile template URLs for each tileset.

## Features

- Fetches `/catalog` from a Martin instance on every reload
- Compact tileset cards with two primary actions:
	- Copy TileJSON URL
	- Copy Tile Template
- URL fragment state for shareable links
- Optional Base URL / Prefix overrides
- Static build output into docs/ for simple hosting

## Quick Start

1) Install dependencies

- npm install

2) Run the dev server

- npm run dev

3) Build static output to docs/

- npm run build

## Serving the static build

Waymarks is designed to be hosted as static files. The build output lives in
docs/ and can be served by any static server. For local preview with budo:

- budo -d docs

## Configuration

### Environment Variables

- VITE_MARTIN_BASE (default: https://tunnel.optgeo.org)
- VITE_MARTIN_PREFIX (default: martin)

### URL Fragment State

Shareable state is stored in the URL fragment (hash). Supported keys:

- base_url
- prefix
- search
- type (all | vector | raster | other)

Example:

- #base_url=https://tunnel.optgeo.org&prefix=martin&type=all

## Martin URL Semantics

Per Martin’s API:

- TileJSON endpoint: /{sourceID}
- Tile endpoint: /{sourceID}/{z}/{x}/{y}

With the default prefix, a tileset like "fuji" maps to:

- TileJSON: https://tunnel.optgeo.org/martin/fuji
- Tiles: https://tunnel.optgeo.org/martin/fuji/{z}/{x}/{y}

## Notes

- The UI intentionally hides name, description, attribution, content_type, and
	content_encoding by default to keep cards compact and task‑focused.
- Search and type filters do not refetch; they filter the cached catalog.
