// Server-only loader for the Wall of Excellence (/results-page).
// Reads CMS entries from content/wall-results/*.md — one file per upload
// batch, each tagged with a wall level (see lib/wall-levels.ts) and a list of
// result screenshot images.

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { newestFirst } from './content-date';
import { emptyWalls, toWallLevel, type WallLevel } from './wall-levels';

export type WallResults = Record<WallLevel, string[]>;

const CONTENT_DIR = path.join(process.cwd(), 'content', 'wall-results');

export function getWallResults(): WallResults {
  const results: WallResults = emptyWalls();
  if (!fs.existsSync(CONTENT_DIR)) return results;

  const entries = fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf-8');
      const { data } = matter(raw);
      return {
        level: toWallLevel(data.clbLevel),
        images: Array.isArray(data.images) ? (data.images as unknown[]).map(String) : [],
        createdAt: data.createdAt,
        id: file,
      };
    })
    // Newest batch first, on every wall. See lib/content-date.ts for why this
    // cannot be a string comparison.
    .sort(newestFirst);

  for (const entry of entries) {
    results[entry.level].push(...entry.images);
  }
  return results;
}

export type WallResultItem = { src: string; level: WallLevel };

/**
 * Every result as one flat list, newest upload batch first across all walls.
 * The Wall of Excellence design (Dec 2026) shows one grid with filter tabs,
 * so "All results" needs the walls mixed by date, not stacked one by one.
 * Reads the same files as getWallResults and does not change their format.
 */
export function getWallResultItems(): WallResultItem[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  const items: WallResultItem[] = [];
  fs.readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const { data } = matter(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf-8'));
      return {
        level: toWallLevel(data.clbLevel),
        images: Array.isArray(data.images) ? (data.images as unknown[]).map(String) : [],
        createdAt: data.createdAt,
        id: file,
      };
    })
    .sort(newestFirst)
    .forEach((entry) => {
      for (const src of entry.images) {
        if (src) items.push({ src, level: entry.level });
      }
    });
  return items;
}
