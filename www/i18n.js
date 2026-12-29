/* The texts are written in English in the code; every other language is a list from the English text to its own.
   The language follows the phone. The player can change it on the first screen. */
import { el } from './lang/el.js';
const LANGS = { el };
export const NAMES = { en: 'English', el: 'Ελληνικά' };
const read = () => { try { return JSON.parse(localStorage.getItem('lang')); } catch { return null; } };
export const phoneLang = () => { for (const l of navigator.languages ?? [navigator.language ?? 'en']) { const k = String(l).slice(0, 2).toLowerCase(); if (NAMES[k]) return k; } return 'en'; };
export let lang = typeof navigator === 'undefined' || typeof localStorage === 'undefined' ? 'en' : NAMES[read()] ? read() : phoneLang();
export function setLang(l) { lang = l; try { localStorage.setItem('lang', JSON.stringify(l)); } catch { /* private window */ } }
export const t = (text, v = {}) => (LANGS[lang]?.[text] ?? text).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const secs = ms => { const x = (ms / 1000).toFixed(1); return lang === 'el' ? x.replace('.', ',') + '″' : x + 's'; };
