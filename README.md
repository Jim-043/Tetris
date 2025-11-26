# Codex Tetris

A modern, mobile-friendly Tetris clone built with vanilla JavaScript and canvas rendering. The app ships as a static bundle that drops straight onto Vercel or any static host.

## Features
- Classic 10x20 board with 7-bag randomizer, soft/hard drop, and wall kicks.
- Responsive HUD with live score, line, and level tracking plus next-piece preview.
- Keyboard and on-screen touch controls for desktop + mobile.
- Zero build tooling - just static files so deploys instantly on Vercel.

## Running Locally
1. Serve the folder with any static server (examples below). Most systems already have one of these tools installed:
   - `npx serve .`
   - `python -m http.server 4173`
   - `bunx serve .`
2. Visit the printed URL (usually `http://localhost:4173`) and start playing.

## Deploying to Vercel
1. Ensure you have a GitHub repository (see next section).
2. In the Vercel dashboard choose **New Project -> Import Git Repository** and pick the repo.
3. Vercel auto-detects that this is a static site and will serve `index.html` from the project root. No build command is required.
4. Optionally keep `vercel.json` in the repo to lock the project to the static builder and a SPA-style fallback.

## Publishing on GitHub
Inside this directory:
```powershell
git init
git add .
git commit -m "feat: add vanilla Tetris app"
git branch -M main
git remote add origin https://github.com/<your-user>/<repo-name>.git
git push -u origin main
```
After the push completes you can connect the repository to Vercel following the steps above.

## Project Structure
```
.
+-- index.html      # App shell + layout
+-- styles.css      # Responsive styling
+-- tetris.js       # Game logic + rendering
+-- vercel.json     # Static deployment config
```