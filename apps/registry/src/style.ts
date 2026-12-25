export const STYLE = `
:root { color-scheme: light dark; --text: #1a1a1a; --back: #fff; --link: #0b4fa8; --line: #767676; --soft: #f2f2f2; }
@media (prefers-color-scheme: dark) {
  :root { --text: #ececec; --back: #121212; --link: #8ab8ff; --line: #8a8a8a; --soft: #222; }
}
* { box-sizing: border-box; }
body { margin: 0; font: 1rem/1.5 system-ui, sans-serif; color: var(--text); background: var(--back); overflow-wrap: anywhere; }
header, main, footer { max-width: 60rem; margin: 0 auto; padding: 0.75rem 1rem; }
a { color: var(--link); }
:focus-visible { outline: 3px solid var(--link); outline-offset: 2px; }
.skip { position: absolute; left: -100rem; }
.skip:focus { position: static; }
nav ul { display: flex; flex-wrap: wrap; gap: 0 1rem; list-style: none; padding: 0; }
form { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: end; }
label { display: block; width: 100%; }
input, button { font: inherit; color: inherit; background: var(--back); border: 1px solid var(--line); border-radius: 4px; padding: 0.5rem; }
input { flex: 1 1 12rem; min-width: 0; }
button { background: var(--soft); }
.scroll { overflow-x: auto; max-width: 100%; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid var(--line); padding: 0.25rem 0.5rem; text-align: left; vertical-align: top; overflow-wrap: normal; }
pre { background: var(--soft); padding: 0.75rem; }
code, pre { font-family: ui-monospace, monospace; font-size: 0.9em; }
.note { border-left: 4px solid var(--line); padding-left: 0.75rem; }
.results li { margin-bottom: 1rem; }
`;
