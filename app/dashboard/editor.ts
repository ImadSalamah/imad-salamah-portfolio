import {dashboardHeader} from './render';
import {escapeText as esc,statuses,artwork} from '../content';
import {aboutText} from '../experience';
import type {Published} from '../content';

export function renderEditor(state:Published,nonce:string,css:string,client:string) {
  const data=esc(JSON.stringify({...state,artwork,statuses,aboutDisplay:aboutText(state.content),
    month:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hebron',year:'numeric',month:'2-digit'}).format(new Date())}));
  return `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow,noarchive">
    <title>Edit portfolio · Imad Salamah</title><link rel="icon" href="/mark.svg">
    <script nonce="${nonce}">try{if(localStorage.getItem('imad-theme')==='light')document.documentElement.dataset.theme='light'}catch{}</script>
    <style nonce="${nonce}">${css}</style></head>
    <body class="editing">${dashboardHeader(true)}
    <main class="wrap" id="editor" data-state="${data}">
      <nav class="dash-nav" aria-label="Dashboard sections"><a href="?">Overview</a><a aria-current="page" href="?edit=1">Edit portfolio</a></nav>
      <div class="top"><h1>Edit portfolio<span>.</span></h1></div>
      <div class="edit-layout">
        <nav id="sections" aria-label="Portfolio sections">
          <button type="button" data-view="profile">Profile</button>
          <button type="button" data-view="jobs">Experience</button>
          <button type="button" data-view="projects">Projects</button>
          <button type="button" data-view="cv">CV</button>
        </nav>
        <div class="editor-body">
          <div id="fields"></div>
          <noscript>Enable JavaScript to edit your portfolio.</noscript>
          <section class="panel cv" id="cv" hidden>
            <h2>Public CV</h2>
            <p class="hint">Both CV links use this file. Upload a PDF you’re comfortable sharing publicly.</p>
            <div class="current-pdf"><div><strong>Imad_Salamah_CV.pdf</strong><p class="hint" id="file-info"></p></div>
            <a id="current-file" target="_blank" rel="noopener">View current CV</a></div>
            <label class="field">Choose a new PDF <input id="cv-file" type="file" accept=".pdf,application/pdf"></label>
            <p class="hint">Up to 5 MB. Publishing replaces the current file immediately, separately from other edits.</p>
            <button type="button" id="upload" class="primary" disabled>Publish PDF</button>
            <p class="notice" id="upload-notice" role="status"></p>
          </section>
          <div class="savebar" id="savebar"><div class="notice" id="notice" role="status"></div>
            <div class="actions"><button type="button" id="discard" class="minor" disabled>Discard</button>
              <button type="button" id="publish" class="primary" disabled>Publish changes</button></div>
          </div>
        </div>
      </div>
      <footer class="row"><form method="post" action="?logout=1"><button class="sign-out" type="submit">Sign out</button></form><span>Imad Salamah</span></footer>
    </main><script nonce="${nonce}">${client}</script></body></html>`;
}
