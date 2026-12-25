import { l } from "@atproto/lex";
import * as ThemeColor from "./color.defs.js";
declare const $nsid = "site.standard.theme.basic";
type $nsid = typeof $nsid;
export { $nsid };
/** A simplified theme definition for publications, providing basic color customization for content display across different platforms and applications. */
type Main = {
    $type: "site.standard.theme.basic";
    /**
     * Color used for links and button backgrounds.
     */
    "accent": l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    /**
     * Color used for content background.
     */
    "background": l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    /**
     * Color used for content text.
     */
    "foreground": l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    /**
     * Color used for button text.
     */
    "accentForeground": l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
};
export type { Main };
/** A simplified theme definition for publications, providing basic color customization for content display across different platforms and applications. */
declare const main: l.RecordSchema<"tid", "site.standard.theme.basic", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "site.standard.theme.basic";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"site.standard.theme.basic", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        $type: "site.standard.theme.basic";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
        $type: "site.standard.theme.basic";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    accent: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    background: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    foreground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    accentForeground: l.$Typed<ThemeColor.Rgb> | l.Unknown$TypedObject;
    $type: "site.standard.theme.basic";
}>;
