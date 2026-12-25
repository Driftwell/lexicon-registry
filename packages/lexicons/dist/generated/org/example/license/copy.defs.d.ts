import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.license.copy";
type $nsid = typeof $nsid;
export { $nsid };
/** A republished copy of a public record, published by the server that republishes it. It points from the copy back to the original. */
type Main = {
    $type: "org.example.license.copy";
    /**
     * The version of the original that was copied.
     */
    "original": RepoStrongRef.Main;
    /**
     * The republished record.
     */
    "copy": RepoStrongRef.Main;
    /**
     * The account of the author of the original.
     */
    "author": l.DidString;
    /**
     * An SPDX license identifier, case-sensitive, or 'LicenseRef-AllRightsReserved' for all rights reserved. No other value or expression.
     */
    "license": "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    /**
     * Whether the content was changed. For articles: the title, the description, the Markdown text or the image hashes differ. Other fields, such as 'site', 'path' and dates, do not count.
     */
    "modified": boolean;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** A republished copy of a public record, published by the server that republishes it. It points from the copy back to the original. */
declare const main: l.RecordSchema<"tid", "org.example.license.copy", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.license.copy";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.license.copy", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        copy: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        author: l.DidString;
        original: RepoStrongRef.Main;
        license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
        modified: boolean;
        $type: "org.example.license.copy";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        copy: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        author: l.DidString;
        original: RepoStrongRef.Main;
        license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
        modified: boolean;
        $type: "org.example.license.copy";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    copy: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    author: l.DidString;
    original: RepoStrongRef.Main;
    license: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "CC-BY-ND-4.0" | "CC-BY-NC-ND-4.0" | "MIT" | "Apache-2.0" | "LicenseRef-AllRightsReserved" | l.UnknownString;
    modified: boolean;
    $type: "org.example.license.copy";
}>;
