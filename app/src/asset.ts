/** Absolute URL for a file in public/. Needed for url() values passed through CSS variables,
 *  which would otherwise resolve against the stylesheet's folder instead of the page. */
export const asset = (path: string) =>
  typeof document === 'undefined' ? path : new URL(path, document.baseURI).href;
