"use client";

/** Applies the saved theme before first paint to avoid a flash of light mode. */
export default function ThemeScript() {
  const code = `(function(){try{var t=localStorage.getItem('pwa-theme')||'light';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
