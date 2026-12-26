// Everything that the site knows about our Lexicons, read once from the
// repository's files.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { descriptionOf, isObject, kindOf, type Json } from './lexicon.ts';
import { DOCUMENTS, renderMarkdown, type DocumentName } from './markdown.ts';

/**
 * Where the rules of each type are, by its name without the namespace: whole
 * documents, or the sections under the named headings.
 */
const RULES: Record<string, { document: DocumentName; sections?: string[] }> = {
  'license.statement': {
    document: 'public-records',
    sections: ['License statement', 'License values'],
  },
  'license.copy': { document: 'public-records', sections: ['Copy record', 'License values'] },
  'content.origin': { document: 'public-records', sections: ['Origin tag'] },
  'layer.editor': { document: 'public-records', sections: ['Editor listing'] },
  'content.images': { document: 'images' },
  'layer.defs': { document: 'entity-uri' },
  'layer.declaration': { document: 'layer-records', sections: ['Layer declaration'] },
  'layer.grant': { document: 'layer-records', sections: ['Grant', 'Protected types'] },
  'layer.change': {
    document: 'layer-records',
    sections: ['History', 'Records that hold no content'],
  },
  'layer.suggestion': {
    document: 'layer-records',
    sections: ['Suggestion', 'Records that hold no content'],
  },
  'layer.publication': {
    document: 'layer-records',
    sections: ['Draft link', 'Records that hold no content'],
  },
  task: { document: 'layer-records', sections: ['Task'] },
  'layer.confirmMove': { document: 'move' },
  'layer.receivedCopy': { document: 'inbox', sections: ['Records', 'Deletion'] },
  'layer.deletedMarker': { document: 'inbox', sections: ['Records', 'Deletion'] },
  'layer.notice': { document: 'inbox', sections: ['Records', 'Known senders'] },
  'layer.senderDecision': { document: 'inbox', sections: ['Records', 'Known senders'] },
  'layer.senderRule': { document: 'inbox', sections: ['Records', 'Known senders'] },
  'layer.listNotices': {
    document: 'inbox',
    sections: ['Who may call', 'Approved record types', 'Methods', 'Known senders'],
  },
  'layer.listReceivedCopies': {
    document: 'inbox',
    sections: ['Who may call', 'Approved record types', 'Methods'],
  },
  'layer.getReceivedCopy': {
    document: 'inbox',
    sections: ['Who may call', 'Approved record types', 'Methods'],
  },
  'layer.listSenders': {
    document: 'inbox',
    sections: ['Who may call', 'Methods', 'Known senders'],
  },
  'layer.getSenderRule': {
    document: 'inbox',
    sections: ['Who may call', 'Methods', 'Known senders'],
  },
  'layer.setSender': {
    document: 'inbox',
    sections: [
      'Who may call',
      'Methods',
      'Known senders',
      'Accepting a stranger',
      'What a sender never learns',
    ],
  },
  'layer.setSenderRule': {
    document: 'inbox',
    sections: ['Who may call', 'Methods', 'Known senders'],
  },
  'layer.deleteReceivedCopy': {
    document: 'inbox',
    sections: [
      'Who may call',
      'Approved record types',
      'Methods',
      'Deletion',
      'What a sender never learns',
    ],
  },
  'layer.getSignedCopy': {
    document: 'signed-copies',
    sections: ['Get a signed copy', 'Signed copy', 'Signed bytes', 'Signature', 'Checking a copy'],
  },
  'layer.notify': { document: 'signed-copies', sections: ['Notices'] },
  message: {
    document: 'mail-records',
    sections: ['Message', 'Limits', 'Final messages'],
  },
  'mail.sent': { document: 'mail-records', sections: ['Send record', 'Send flow', 'Never shared'] },
  'mail.state': { document: 'mail-records', sections: ['Message state', 'Never shared'] },
  'layer.getItem': {
    document: 'layer-methods',
    sections: ['Calls and authentication', 'Get an item'],
  },
  'layer.listShared': {
    document: 'layer-methods',
    sections: ['Calls and authentication', 'List shared items'],
  },
  'layer.requestChange': {
    document: 'layer-methods',
    sections: [
      'Calls and authentication',
      'Ask for a change',
      'The patch',
      'StaleBase',
      'Request IDs and repeats',
      'Signed summary',
    ],
  },
  'layer.getFile': { document: 'files' },
  'layer.uploadFile': { document: 'files' },
  'layer.getRequest': {
    document: 'layer-methods',
    sections: ['Calls and authentication', 'Check a request'],
  },
  'layer.listGrants': {
    document: 'layer-methods',
    sections: ['Calls and authentication', 'List own grants'],
  },
  'content.addressProof': { document: 'address-proof' },
  'registry.defs': {
    document: 'registry-queries',
    sections: ['Editor result', 'Service result', 'Rules for callers'],
  },
  'registry.service': { document: 'service-listing', sections: ['Service record', 'Proof'] },
  'registry.searchServices': {
    document: 'service-listing',
    sections: ['Search services', 'Rules for callers'],
  },
  'registry.getServices': {
    document: 'service-listing',
    sections: ['Get services', 'Rules for callers'],
  },
  'registry.searchEditors': {
    document: 'registry-queries',
    sections: ['Search editors', 'Rules for callers'],
  },
  'registry.getEditors': {
    document: 'registry-queries',
    sections: ['Get editors', 'Rules for callers'],
  },
  'registry.listEditorVersions': {
    document: 'registry-queries',
    sections: ['List editor versions', 'Rules for callers'],
  },
  'vouch.person': { document: 'vouches', sections: ['Vouch record', 'Which vouches count'] },
  'vouch.accept': { document: 'vouches', sections: ['Acceptance', 'Which vouches count'] },
  'vouch.ignore': { document: 'vouches', sections: ['Ignored vouchers'] },
  'vouch.getPaths': {
    document: 'vouches',
    sections: ['Paths', 'While the index is not ready', 'Which vouches count'],
  },
  'vouch.getCounts': {
    document: 'vouches',
    sections: ['Counts', 'While the index is not ready', 'Which vouches count'],
  },
};

export interface Example {
  file: string;
  valid: boolean;
  json: string;
}

export interface OurType {
  nsid: string;
  /** Title of its rules, such as "License statement". */
  title: string;
  kind: string;
  description: string;
  schema: Json;
  path: string;
  state: string;
  published?: { uri: string; cid: string };
  examples: Example[];
  history: { version: string; html: string }[];
  rules: { document: DocumentName; html: string };
}

export interface Content {
  types: Map<string, OurType>;
  documents: Map<DocumentName, { title: string; html: string }>;
}

const read = (path: string): string => readFileSync(path, 'utf8');

const readObject = (path: string): Json => {
  const value: unknown = JSON.parse(read(path));
  if (!isObject(value)) throw new Error(`${path} does not hold a JSON object`);
  return value;
};

const jsonFiles = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.json'))
        .sort()
    : [];

/** The `## ` section under the heading that starts with `title`, heading included. */
function section(text: string, title: string, document: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex(
    (line) => line === `## ${title}` || line.startsWith(`## ${title}:`),
  );
  if (start < 0) throw new Error(`docs/${document}.md has no section "${title}"`);
  const length = lines.slice(start + 1).findIndex((line) => line.startsWith('## '));
  return lines.slice(start, length < 0 ? lines.length : start + 1 + length).join('\n');
}

/** The entries of the changelog, each with the version heading above it. */
function changelogEntries(text: string): { version: string; text: string }[] {
  const entries: { version: string; text: string }[] = [];
  let version = '';
  let open = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) {
      version = line.slice(3).trim();
      open = false;
    } else if (version !== '' && line.startsWith('- ')) {
      entries.push({ version, text: line.slice(2) });
      open = true;
    } else if (open && /^\s+\S/.test(line)) {
      const last = entries.at(-1);
      if (last) last.text += ` ${line.trim()}`;
    } else open = false;
  }
  return entries;
}

export function loadContent(root: string, repositoryUrl: string): Content {
  const namespace = String(readObject(join(root, 'namespace.json')).namespace);
  const lexicons = join(root, 'lexicons');
  const status = readObject(join(lexicons, 'status.json'));
  const changelogFile = join(root, 'CHANGELOG.md');
  const changelog = existsSync(changelogFile) ? changelogEntries(read(changelogFile)) : [];
  const docs = new Map(
    DOCUMENTS.flatMap((name) => {
      const file = join(root, 'docs', `${name}.md`);
      return existsSync(file) ? [[name, read(file)] as const] : [];
    }),
  );
  const titleOf = (text: string): string => /^#{1,2} ([^:\n]+)/m.exec(text)?.[1]?.trim() ?? '';

  const documents: Content['documents'] = new Map(
    [...docs].map(([name, text]) => [
      name,
      { title: titleOf(text), html: renderMarkdown(text, name, repositoryUrl, true) },
    ]),
  );

  const types = new Map<string, OurType>();
  for (const file of jsonFiles(lexicons)) {
    if (file === 'status.json') continue;
    const schema = readObject(join(lexicons, file));
    const nsid = String(schema.id);
    const short = nsid.startsWith(`${namespace}.`) ? nsid.slice(namespace.length + 1) : nsid;
    const entry = isObject(status[nsid]) ? status[nsid] : {};
    const state = String(entry.state ?? 'draft');

    // A type that the map does not know has a page without rules.
    const place = Object.hasOwn(RULES, short) ? RULES[short] : undefined;
    let rules: OurType['rules'] = { document: 'public-records', html: '' };
    let title = '';
    if (place) {
      const text = docs.get(place.document);
      if (text === undefined) throw new Error(`docs/${place.document}.md is missing`);
      const parts = place.sections
        ? place.sections.map((name) => section(text, name, place.document)).join('\n\n')
        : text.replace(/^# .*\n/, '');
      title = titleOf(place.sections ? parts : text);
      rules = {
        document: place.document,
        html: renderMarkdown(parts, place.document, repositoryUrl, false),
      };
    }

    const examples = ['valid', 'invalid'].flatMap((kind) => {
      const folder = join(root, 'packages/lexicons/examples', nsid, kind);
      return jsonFiles(folder).map((name) => ({
        file: name,
        valid: kind === 'valid',
        json: read(join(folder, name)).trimEnd(),
      }));
    });

    // The end of a dotted name, because changing the namespace leaves old names behind.
    const named = new RegExp(`\\.${short.replaceAll('.', '\\.')}(?![A-Za-z0-9-]|\\.[A-Za-z0-9])`);
    const history = changelog
      .filter((line) => named.test(line.text))
      .map(({ version, text }) => ({
        version,
        html: renderMarkdown(text, 'conventions', repositoryUrl, false),
      }));

    types.set(nsid, {
      nsid,
      title,
      kind: kindOf(schema),
      description: descriptionOf(schema),
      schema,
      path: `lexicons/${file}`,
      state,
      ...(state === 'published' && typeof entry.uri === 'string' && typeof entry.cid === 'string'
        ? { published: { uri: entry.uri, cid: entry.cid } }
        : {}),
      examples,
      history,
      rules,
    });
  }
  return { types, documents };
}

export const rulesMapped = (short: string): boolean => Object.hasOwn(RULES, short);
