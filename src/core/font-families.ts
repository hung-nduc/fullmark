/**
 * Each `font`'s family name (null for the system's stack): all the page runtime needs of the font registry
 * (`core/fonts`), whose files and ranges only the build reads, so the runtime does not carry them.
 */
export const FAMILIES = { system: null, sans: "Be Vietnam Pro", serif: "Source Serif 4", readable: "Lexend" } as const;
