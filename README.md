# Bawler — Personal Cry Diary

A soft, private personal cry diary with effortless one-screen logging, on-device voice venting, streak-free trends, and multi-year keepsake yearbooks.

## Features

- **One-Screen Logging**: Quickly log cry sessions with intensity, context, and post-cry reflection.
- **On-Device Voice Venting**: Record voice vents directly in the browser with local tagging.
- **Diary Timeline**: Browse, filter, and revisit past entries.
- **Streak-Free Trends**: Gentle analytics without guilt-inducing streaks.
- **Comfort Vault**: Save personal comfort items and coping resources.
- **Printable Keepsake Summaries**: Export or print multi-year summaries.
- **Local SQLite Persistence**: All data is stored locally in `data/bawler.sqlite` via `better-sqlite3`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide React
- **Backend**: Express, `better-sqlite3` (SQLite in WAL mode)

## Getting Started

1. **Install dependencies**:
   ```bash
   bun install
   # or
   npm install
   ```

2. **Run the development server**:
   ```bash
   npm run dev
   ```
   The server starts on `http://localhost:3000` (or the port specified in `PORT`).

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Express + Vite development server (`tsx server.ts`) |
| `npm run build` | Build the frontend for production (`vite build`) |
| `npm run start` | Run the production server (`node server.ts`) |
| `npm run preview` | Preview the production Vite build |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist` and `server.js` |
