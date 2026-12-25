import { l } from "@atproto/lex";
declare const $nsid = "site.standard.theme.color";
type $nsid = typeof $nsid;
export { $nsid };
type Rgb = {
    $type?: "site.standard.theme.color#rgb";
    "b": number;
    "g": number;
    "r": number;
};
export type { Rgb };
declare const rgb: l.TypedObjectSchema<"site.standard.theme.color#rgb", l.Validator<Rgb, Rgb>>;
export { rgb };
type Rgba = {
    $type?: "site.standard.theme.color#rgba";
    "a": number;
    "b": number;
    "g": number;
    "r": number;
};
export type { Rgba };
declare const rgba: l.TypedObjectSchema<"site.standard.theme.color#rgba", l.Validator<Rgba, Rgba>>;
export { rgba };
