const $ = globalThis.jQuery;
const _ = globalThis._;

if (!$ || !_) {
    throw new Error(
        'Load the bundled jQuery and Underscore scripts before the application.',
    );
}

export { $, _ };
