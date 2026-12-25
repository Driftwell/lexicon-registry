import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { listFiles } from './files.mjs';

/**
 * Runs each generator. `<topic>.mjs` exports `generate()`, which returns the
 * content of each file of `vectors/<topic>/` by its name. A generator must give
 * the same bytes every time: fixed keys, fixed times, deterministic signatures.
 *
 * @param {string} generators Folder of the generators; may not exist.
 * @returns {Promise<Map<string, Map<string, Buffer>>>} Files by topic.
 */
export async function generateVectors(generators) {
  const topics = new Map();
  for (const file of listFiles(generators).filter((name) => /^[^/]+\.mjs$/.test(name))) {
    const { generate } = await import(pathToFileURL(join(generators, file)).href);
    const files = Object.entries(await generate()).map(
      ([name, content]) => /** @type {[string, Buffer]} */ ([name, Buffer.from(content)]),
    );
    topics.set(basename(file, '.mjs'), new Map(files));
  }
  return topics;
}

/**
 * Replaces the folder of every generated topic with a fresh run.
 *
 * @param {string} generators
 * @param {string} vectors
 */
export async function writeVectors(generators, vectors) {
  for (const [topic, files] of await generateVectors(generators)) {
    rmSync(join(vectors, topic), { recursive: true, force: true });
    for (const [name, content] of files) {
      mkdirSync(dirname(join(vectors, topic, name)), { recursive: true });
      writeFileSync(join(vectors, topic, name), content);
    }
  }
}

/**
 * Differences between the committed files of the generated topics and a fresh
 * run. Topics without a generator are written by hand and are not compared.
 *
 * @param {string} generators
 * @param {string} vectors
 * @returns {Promise<string[]>}
 */
export async function vectorProblems(generators, vectors) {
  /** @type {string[]} */
  const problems = [];
  for (const [topic, files] of await generateVectors(generators)) {
    const committed = new Set(listFiles(join(vectors, topic)));
    for (const [name, content] of files) {
      if (!committed.delete(name)) problems.push(`missing: ${topic}/${name}`);
      else if (!readFileSync(join(vectors, topic, name)).equals(content)) {
        problems.push(`differs: ${topic}/${name}`);
      }
    }
    for (const name of committed) problems.push(`not generated: ${topic}/${name}`);
  }
  return problems;
}
