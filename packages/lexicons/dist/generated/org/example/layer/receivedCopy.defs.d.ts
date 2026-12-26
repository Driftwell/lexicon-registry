import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.receivedCopy";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: one version of an item that another account sent to the owner, with the proof to check it offline. There is one record for each received version. It is stored only after the copy verifies for this owner, sender and item. An app can delete one but never change one. */
type Main = {
    $type: "org.example.layer.receivedCopy";
    /**
     * The signed copy and its evidence. 'receivedAt' of the bundle is the time of receipt.
     */
    "bundle": LayerDefs.CopyBundle;
};
export type { Main };
/** Private item of a layer: one version of an item that another account sent to the owner, with the proof to check it offline. There is one record for each received version. It is stored only after the copy verifies for this owner, sender and item. An app can delete one but never change one. */
declare const main: l.RecordSchema<"tid", "org.example.layer.receivedCopy", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.receivedCopy";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.receivedCopy", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        bundle: LayerDefs.CopyBundle;
        $type: "org.example.layer.receivedCopy";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        bundle: LayerDefs.CopyBundle;
        $type: "org.example.layer.receivedCopy";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    bundle: LayerDefs.CopyBundle;
    $type: "org.example.layer.receivedCopy";
}>;
