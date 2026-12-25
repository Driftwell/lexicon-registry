// JSON Patch (RFC 6902) as text, which is how a change request carries it. The
// rules are in docs/layer-methods.md. A patch comes from someone else, so
// reading and applying it have limits. The functions make no network calls.
/** A patch that cannot be read, written or applied. */
export class InvalidPatchError extends Error {
    name = 'InvalidPatchError';
}
/** Sizes are in bytes of JSON text in UTF-8. */
export const PATCH_LIMITS = Object.freeze({
    /** Size of the patch text. */
    text: 1_048_576,
    operations: 10_000,
    /** Size of the document at any step of applying a patch. */
    result: 8_388_608,
    /** Size of all values that the `copy` operations of one patch copy. */
    copied: 8_388_608,
    /** Levels of arrays and objects. */
    depth: 257,
});
const refuse = (why) => {
    throw new InvalidPatchError(why);
};
const encoder = new TextEncoder();
const bytesOf = (text) => encoder.encode(text).length;
const isPlainObject = (value) => {
    if (typeof value !== 'object' || value === null)
        return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};
/** A copy of a JSON value, which refuses what a record cannot hold. */
function clone(value, depth = 0) {
    if (value === null || typeof value === 'boolean' || typeof value === 'string')
        return value;
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : refuse('a number that JSON cannot hold');
    }
    if (depth >= PATCH_LIMITS.depth)
        return refuse('nested too deeply');
    if (Array.isArray(value))
        return Array.from(value, (item) => clone(item, depth + 1));
    if (!isPlainObject(value))
        return refuse('a value that JSON cannot hold');
    return Object.fromEntries(Object.entries(value).map(([key, item]) => {
        if (key === '__proto__')
            return refuse('a "__proto__" key');
        return [key, clone(item, depth + 1)];
    }));
}
/** The size of a value as JSON text. */
function sizeOf(value, depth = 0) {
    if (typeof value !== 'object' || value === null)
        return bytesOf(JSON.stringify(value));
    if (depth >= PATCH_LIMITS.depth)
        return refuse('nested too deeply');
    const sizes = Array.isArray(value)
        ? value.map((item) => sizeOf(item, depth + 1))
        : Object.entries(value).map(([key, item]) => keySize(key) + sizeOf(item, depth + 1));
    // Two brackets, and a comma between the entries.
    return sizes.reduce((sum, size) => sum + size, 2 + Math.max(0, sizes.length - 1));
}
/** A key of an object as JSON text, with its colon. */
const keySize = (key) => bytesOf(JSON.stringify(key)) + 1;
/** The reference tokens of a JSON Pointer (RFC 6901), or `undefined`. */
function segmentsOf(pointer) {
    if (pointer === '')
        return [];
    if (!pointer.startsWith('/') || /~(?![01])/.test(pointer))
        return undefined;
    return pointer
        .slice(1)
        .split('/')
        .map((token) => token.replaceAll('~1', '/').replaceAll('~0', '~'));
}
function pointer(value) {
    if (typeof value !== 'string')
        return refuse('a path is text');
    const segments = segmentsOf(value) ?? refuse('not a JSON Pointer');
    if (segments.includes('__proto__'))
        return refuse('a "__proto__" segment');
    if (segments.length > PATCH_LIMITS.depth)
        return refuse('a path that is too long');
    return value;
}
/** The operations of a patch, with only the members that count (RFC 6902, 4). */
function operationsOf(value) {
    if (!Array.isArray(value))
        return refuse('a patch is an array of operations');
    if (value.length > PATCH_LIMITS.operations)
        return refuse('too many operations');
    return Array.from(value, (entry) => {
        if (!isPlainObject(entry))
            return refuse('an operation is an object');
        const { op } = entry;
        const path = pointer(entry['path']);
        switch (op) {
            case 'add':
            case 'replace':
            case 'test':
                if (entry['value'] === undefined)
                    return refuse(`"${op}" needs a value`);
                return { op, path, value: clone(entry['value']) };
            case 'remove':
                return { op, path };
            case 'move':
            case 'copy':
                return { op, from: pointer(entry['from']), path };
            default:
                return refuse('an unknown operation');
        }
    });
}
/**
 * Refuses JSON text in which an object has a key twice: parsers do not agree on
 * which one counts. The text must already be valid JSON.
 */
function refuseDuplicateKeys(text) {
    // One entry for each open object or array; arrays have no keys.
    const open = [];
    let atKey = false;
    // Outside a string, only these characters matter.
    for (const [token] of text.matchAll(/"(?:[^"\\]|\\[^])*"|[{}[\],:]/g)) {
        if (token === '{' || token === '[') {
            if (open.length > PATCH_LIMITS.depth)
                refuse('nested too deeply');
            open.push(token === '{' ? new Set() : undefined);
            atKey = token === '{';
        }
        else if (token === '}' || token === ']') {
            open.pop();
            atKey = false;
        }
        else if (token === ',') {
            atKey = open.at(-1) !== undefined;
        }
        else if (token === ':') {
            atKey = false;
        }
        else if (atKey) {
            const keys = open.at(-1);
            const key = JSON.parse(token);
            if (keys?.has(key))
                refuse('a key twice in one object');
            keys?.add(key);
        }
    }
}
/**
 * The operations in the text of a patch.
 *
 * @throws {InvalidPatchError} If the text is not a patch, has a key twice in one
 *   object or is over a limit.
 */
export function readPatch(text) {
    if (typeof text !== 'string' || bytesOf(text) > PATCH_LIMITS.text) {
        return refuse('a patch is text of at most 1 MiB');
    }
    let value;
    try {
        value = JSON.parse(text);
    }
    catch {
        return refuse('not JSON text');
    }
    refuseDuplicateKeys(text);
    return operationsOf(value);
}
/**
 * The text of a patch, as `requestChange` takes it in `patch`.
 *
 * @throws {InvalidPatchError} If the operations are no patch or over a limit.
 */
export function writePatch(operations) {
    const text = JSON.stringify(operationsOf(operations));
    if (bytesOf(text) > PATCH_LIMITS.text)
        return refuse('a patch is text of at most 1 MiB');
    return text;
}
const INDEX = /^(?:0|[1-9][0-9]*)$/;
/** The position in an array that a token names, from 0 up to `end`. */
function indexOf(token, end) {
    const index = INDEX.test(token) ? Number(token) : Number.NaN;
    return index <= end ? index : refuse('no such array entry');
}
function has(target, token) {
    if (Array.isArray(target))
        return INDEX.test(token) && Number(token) < target.length;
    return Object.hasOwn(target, token);
}
function get(target, segments) {
    return segments.reduce((value, token) => {
        if (typeof value !== 'object' || value === null || !has(value, token)) {
            return refuse('the path does not exist');
        }
        return value[token];
    }, target);
}
/** Whether an object has more than `count` members, without listing them all. */
function hasMoreThan(target, count) {
    let found = 0;
    for (const key in target) {
        if (Object.hasOwn(target, key) && ++found > count)
            return true;
    }
    return false;
}
/**
 * Applies one operation after another to a copy of a document. `onShift` gets
 * the path of each array to which an entry is added or from which one is
 * removed.
 */
function patcher(document, onShift = () => { }) {
    let root = clone(document);
    let size = sizeOf(root);
    let copied = 0;
    const grow = (by) => {
        size += by;
        if (by > 0 && size > PATCH_LIMITS.result)
            refuse('the result is too large');
    };
    const parentOf = (segments) => {
        const parent = get(root, segments.slice(0, -1));
        if (typeof parent !== 'object' || parent === null)
            return refuse('the path does not exist');
        return { parent: parent, token: segments.at(-1) };
    };
    // `bytes` is the size of the value, so that a moved value is not measured again.
    const add = (segments, value, bytes) => {
        if (segments.length === 0) {
            root = value;
            return grow(bytes - size);
        }
        const { parent, token } = parentOf(segments);
        if (Array.isArray(parent)) {
            const index = token === '-' ? parent.length : indexOf(token, parent.length);
            onShift(segments.slice(0, -1));
            grow(bytes + (parent.length > 0 ? 1 : 0));
            parent.splice(index, 0, value);
        }
        else if (Object.hasOwn(parent, token)) {
            grow(bytes - sizeOf(parent[token]));
            parent[token] = value;
        }
        else {
            grow(bytes + keySize(token) + (hasMoreThan(parent, 0) ? 1 : 0));
            parent[token] = value;
        }
    };
    const remove = (segments) => {
        if (segments.length === 0)
            return refuse('the whole document cannot be removed');
        const { parent, token } = parentOf(segments);
        const value = get(parent, [token]);
        const bytes = sizeOf(value);
        if (Array.isArray(parent)) {
            onShift(segments.slice(0, -1));
            grow(-bytes - (parent.length > 1 ? 1 : 0));
            parent.splice(Number(token), 1);
        }
        else {
            grow(-bytes - keySize(token) - (hasMoreThan(parent, 1) ? 1 : 0));
            Reflect.deleteProperty(parent, token);
        }
        return { value, bytes };
    };
    const replace = (segments, value) => {
        const bytes = sizeOf(value);
        if (segments.length === 0)
            return add(segments, value, bytes);
        const { parent, token } = parentOf(segments);
        grow(bytes - sizeOf(get(parent, [token])));
        parent[token] = value;
    };
    return {
        apply(operation) {
            const path = segmentsOf(operation.path);
            switch (operation.op) {
                case 'add':
                    return add(path, clone(operation.value), sizeOf(operation.value));
                case 'replace':
                    return replace(path, clone(operation.value));
                case 'test':
                    if (!equals(get(root, path), operation.value))
                        refuse('a "test" failed');
                    return;
                case 'remove':
                    remove(path);
                    return;
                case 'copy': {
                    const value = get(root, segmentsOf(operation.from));
                    const bytes = sizeOf(value);
                    copied += bytes;
                    if (copied > PATCH_LIMITS.copied)
                        refuse('too much is copied');
                    return add(path, clone(value), bytes);
                }
                case 'move': {
                    const from = segmentsOf(operation.from);
                    get(root, from);
                    if (operation.from === operation.path)
                        return;
                    if (operation.path.startsWith(`${operation.from}/`))
                        refuse('a move into itself');
                    const moved = remove(from);
                    return add(path, moved.value, moved.bytes);
                }
            }
        },
        // The last copy also refuses a result that moves have nested too deeply.
        result: () => clone(root),
    };
}
/** Whether two JSON values are equal, in the sense of the `test` operation. */
function equals(a, b, depth = 0) {
    if (a === b)
        return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null)
        return false;
    if (depth >= PATCH_LIMITS.depth || Array.isArray(a) !== Array.isArray(b))
        return false;
    const keys = Object.keys(a);
    return (keys.length === Object.keys(b).length &&
        keys.every((key) => Object.hasOwn(b, key) &&
            equals(a[key], b[key], depth + 1)));
}
/**
 * The document after a patch. The document is in its JSON form (`$link` and
 * `$bytes`, not decoded values) and is not changed. Either every operation
 * applies or none does.
 *
 * @throws {InvalidPatchError} If an operation does not apply or a limit is
 *   passed.
 */
export function applyPatch(document, patch) {
    const target = patcher(document);
    for (const operation of operationsOf(patch))
        target.apply(operation);
    return target.result();
}
/**
 * Whether a patch of `document` changes only what the `fields` of a grant cover.
 * A pointer covers its field and everything below it. Both paths of `move` and
 * `copy` count, and `test` does not. Adding or removing an array entry needs the
 * whole array covered, because other entries change position. Without `fields`,
 * everything is covered.
 *
 * This does not say that the patch applies: use `applyPatch` on the same
 * document.
 *
 * @throws {InvalidPatchError} If the operations are no patch.
 */
export function patchAllowedByFields(patch, fields, document) {
    const operations = operationsOf(patch);
    if (fields === undefined)
        return true;
    const allowed = fields.map(segmentsOf).filter((field) => field !== undefined);
    const covered = (path) => allowed.some((field) => field.every((token, index) => path[index] === token));
    const paths = operations.flatMap((operation) => {
        if (operation.op === 'test')
            return [];
        return 'from' in operation ? [operation.from, operation.path] : [operation.path];
    });
    if (!paths.every((path) => covered(segmentsOf(path))))
        return false;
    let shiftsAllowed = true;
    try {
        const target = patcher(document, (array) => {
            shiftsAllowed &&= covered(array);
        });
        for (const operation of operations)
            target.apply(operation);
    }
    catch (error) {
        // The patch does not apply to this document, so nothing of it is saved.
        if (!(error instanceof InvalidPatchError))
            throw error;
    }
    return shiftsAllowed;
}
