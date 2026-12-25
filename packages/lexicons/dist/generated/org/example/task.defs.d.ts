import { l } from "@atproto/lex";
declare const $nsid = "org.example.task";
type $nsid = typeof $nsid;
export { $nsid };
/** A private task: a small type of our own for sharing and changing items. */
type Main = {
    $type: "org.example.task";
    "title": string;
    /**
     * If missing, 'open'.
     */
    "status"?: "open" | "done" | l.UnknownString;
    "description"?: string;
    /**
     * A file of the task.
     */
    "file"?: l.BlobRef;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** A private task: a small type of our own for sharing and changing items. */
declare const main: l.RecordSchema<"tid", "org.example.task", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.task";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.task", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        file?: l.BlobRef | undefined;
        title: string;
        description?: string | undefined;
        status?: ("open" | "done" | l.UnknownString) | undefined;
        createdAt: l.DatetimeString;
        $type: "org.example.task";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        file?: l.BlobRef | undefined;
        title: string;
        description?: string | undefined;
        status?: ("open" | "done" | l.UnknownString) | undefined;
        createdAt: l.DatetimeString;
        $type: "org.example.task";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    file?: l.BlobRef | undefined;
    title: string;
    description?: string | undefined;
    status?: ("open" | "done" | l.UnknownString) | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.task";
}>;
