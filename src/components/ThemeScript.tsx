/** Applies the saved theme before first paint (dark by default). */
export default function ThemeScript() {
  const code = `(function(){try{var t=localStorage.getItem('pwa-theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
