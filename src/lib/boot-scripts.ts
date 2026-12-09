/**
 * Inline scripts that run before first paint, and the storage keys they
 * read. Kept out of "use client" modules: a server component that imports
 * a string from a client module gets a client reference, not the string.
 */

export const TEXT_SIZE_KEY = "plainly.textSize";
export const UI_LANG_KEY = "plainly.uiLang";
export const THEME_KEY = "plainly.theme";

export const BOOT_SCRIPT = `try{var s=localStorage.getItem("${TEXT_SIZE_KEY}");if(s&&s!=="100")document.documentElement.style.fontSize=s+"%";if(localStorage.getItem("${UI_LANG_KEY}")==="hi")document.documentElement.lang="hi";if(localStorage.getItem("${THEME_KEY}")==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}`;
