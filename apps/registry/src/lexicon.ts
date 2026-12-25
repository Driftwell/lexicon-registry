// Reads the parts of a Lexicon that the site shows. Network schemas are untrusted,
// so nothing here assumes a type, and every list is bounded.

export type Json = Record<string, unknown>;

export const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const string = (value: unknown): string => (typeof value === 'string' ? value : '');

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];

const MAX_DEFS = 100;
const MAX_FIELDS = 200;
const MAX_VALUES = 100;

export interface Field {
  name: string;
  type: string;
  required: boolean;
  limits: string[];
  description: string;
}

export interface Definition {
  name: string;
  type: string;
  key: string;
  description: string;
  /** The limits of a definition that is not an object, such as a string or token. */
  limits: string[];
  groups: { title: string; fields: Field[] }[];
}

function typeOf(schema: Json, depth = 0): string {
  const type = string(schema.type) || 'unknown';
  if (type === 'ref') return `ref ${string(schema.ref)}`;
  if (type === 'union') return `union of ${strings(schema.refs).join(', ') || 'nothing'}`;
  if (type === 'array' && isObject(schema.items) && depth < 3) {
    return `array of ${typeOf(schema.items, depth + 1)}`;
  }
  return type;
}

const LIMITS = [
  'format',
  'minLength',
  'maxLength',
  'minGraphemes',
  'maxGraphemes',
  'minimum',
  'maximum',
  'maxSize',
  'const',
  'default',
];
const LISTS = ['accept', 'enum', 'knownValues'];

// Anything else is left out: turning an object into text can throw.
const isSimple = (value: unknown) => ['string', 'number', 'boolean'].includes(typeof value);

function limitsOf(schema: Json): string[] {
  const out: string[] = [];
  for (const source of [schema, isObject(schema.items) ? schema.items : undefined]) {
    if (!source) continue;
    const prefix = source === schema ? '' : 'items: ';
    for (const name of LIMITS) {
      const value = source[name];
      if (isSimple(value)) {
        out.push(`${prefix}${name} ${String(value)}`);
      }
    }
    for (const name of LISTS) {
      const values = Array.isArray(source[name]) ? source[name].filter(isSimple) : [];
      if (values.length > 0) {
        out.push(`${prefix}${name}: ${values.slice(0, MAX_VALUES).map(String).join(', ')}`);
      }
    }
  }
  return out;
}

function fieldsOf(object: Json): Field[] {
  const properties = isObject(object.properties) ? object.properties : {};
  const required = strings(object.required);
  return Object.entries(properties)
    .slice(0, MAX_FIELDS)
    .map(([name, value]) => {
      const schema = isObject(value) ? value : {};
      return {
        name,
        type: typeOf(schema),
        required: required.includes(name),
        limits: limitsOf(schema),
        description: string(schema.description),
      };
    });
}

/** The objects of a definition that have fields, by what they are. */
function groupsOf(def: Json): { title: string; schema: unknown }[] {
  switch (def.type) {
    case 'object':
    case 'params':
      return [{ title: 'Fields', schema: def }];
    case 'record':
      return [{ title: 'Fields', schema: def.record }];
    case 'query':
    case 'procedure':
    case 'subscription':
      return [
        { title: 'Parameters', schema: def.parameters },
        { title: 'Input', schema: isObject(def.input) ? def.input.schema : undefined },
        { title: 'Output', schema: isObject(def.output) ? def.output.schema : undefined },
        { title: 'Message', schema: isObject(def.message) ? def.message.schema : undefined },
      ];
    default:
      return [];
  }
}

export function definitions(schema: Json): Definition[] {
  const defs = isObject(schema.defs) ? schema.defs : {};
  return Object.entries(defs)
    .slice(0, MAX_DEFS)
    .map(([name, value]) => {
      const def = isObject(value) ? value : {};
      const groups = groupsOf(def).flatMap(({ title, schema: object }) => {
        if (!isObject(object)) return [];
        if (object.type !== 'object' && object.type !== 'params' && object !== def) {
          return [{ title: `${title}: ${typeOf(object)}`, fields: [] }];
        }
        return [{ title, fields: fieldsOf(object) }];
      });
      return {
        name,
        type: typeOf(def),
        key: string(def.key),
        description: string(def.description),
        limits: groups.length > 0 ? [] : limitsOf(def),
        groups,
      };
    });
}

/** The description of the main definition, or of the Lexicon. */
export function descriptionOf(schema: Json): string {
  const main = isObject(schema.defs) && isObject(schema.defs.main) ? schema.defs.main : {};
  return string(main.description) || string(schema.description);
}

export function kindOf(schema: Json): string {
  const main = isObject(schema.defs) && isObject(schema.defs.main) ? schema.defs.main : {};
  return string(main.type) || 'defs';
}
