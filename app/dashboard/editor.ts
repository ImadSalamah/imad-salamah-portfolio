import {skillIcons} from '../skills';
import {dashboardHeader} from './render';
import {escapeText as esc,statuses,artwork} from '../content';
import {aboutText} from '../experience';
import type {Published} from '../content';

export function renderEditor(state:Published,nonce:string,css:string,client:string) {
  const data=esc(JSON.stringify({...state,icons:Object.keys(skillIcons),artwork,statuses,aboutDisplay:aboutText(state.content),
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
      <div class="top edit-title"><h1>Edit portfolio<span>.</span></h1>
        <button type="button" class="secondary preview-switch" aria-controls="viewer" aria-pressed="false">Live preview</button>
      </div>
      <div class="edit-layout">
        <nav id="sections" aria-label="Portfolio sections">
          <button type="button" data-view="profile">Profile</button>
          <button type="button" data-view="jobs">Experience</button>
          <button type="button" data-view="projects">Projects</button>
          <button type="button" data-view="skills">Skills</button>
          <button type="button" data-view="certificates">Certificates</button>
          <button type="button" data-view="cv">CV</button>
          <button type="button" data-view="history">Version history</button>
          <button type="button" data-view="alerts">Email alerts</button>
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
            <div class="actions pdf-actions">
              <button type="button" id="upload" class="primary" disabled>Publish PDF</button>
              <a id="selected-pdf" class="minor" target="_blank" rel="noopener" hidden>Preview PDF</a>
              <button type="button" id="clear-pdf" class="minor" hidden>Clear</button>
            </div>
            <p class="notice" id="upload-notice" role="status"></p>
          </section>
          <section class="panel utility" id="versions" hidden>
            <h2>Version history</h2>
            <p class="hint">Each publication saves the previous portfolio, images and CV. Restoring a version creates another entry. Messages, analytics and email settings stay unchanged.</p>
            <p class="notice" id="history-success" role="status" data-kind="success"></p><div id="versions-list"></div><p class="notice" id="version-notice" role="status"></p>
            <button type="button" id="older" class="secondary" hidden>Show older versions</button>
          </section>
          <section class="panel utility" id="alerts" hidden>
            <h2>Email alerts</h2>
            <p class="hint">Receive a notification when a new message reaches your inbox. ShipMyForm receives your notification address and a generic alert. Visitor details stay in your dashboard.</p>
            <div class="alert-state"><strong id="recipient"></strong><span class="badge" id="enabled"></span></div>
            <p class="hint" id="latest"></p>
            <p class="hint">On first use, check your inbox or spam for a ShipMyForm email and claim the form for this site. Delivery is subject to the service’s free quota and a local limit of 30 alerts per hour.</p>
            <div class="actions"><button type="button" id="test-mail" class="secondary" disabled>Send test email</button>
            <button type="button" id="toggle-mail" class="minor" disabled>Pause alerts</button></div>
            <p class="notice" id="mail-notice" role="status"></p>
          </section>
          <div class="savebar" id="savebar"><div class="notice" id="notice" role="status"></div>
            <div class="actions"><button type="button" class="minor preview-switch" aria-controls="viewer" aria-pressed="false">Preview</button><button type="button" id="discard" class="minor" disabled>Discard</button>
              <button type="button" id="publish" class="primary" disabled>Publish changes</button></div>
          </div>
        </div>
        <aside id="viewer" class="panel" hidden aria-label="Private portfolio preview">
          <div class="preview-head">
            <strong id="preview-title">Live preview</strong>
            <div class="actions">
              <button type="button" id="phone" class="minor" aria-pressed="false">Mobile</button>
              <button type="button" id="expand" class="minor" aria-pressed="false">Expand</button>
              <button type="button" id="close-view" class="minor" aria-label="Close preview">✕</button>
            </div>
          </div>
          <p class="notice" id="preview-status" role="status"></p>
          <iframe title="Portfolio preview" referrerpolicy="no-referrer"></iframe>
        </aside>
      </div>
      <footer class="row"><form method="post" action="?logout=1"><button class="sign-out" type="submit">Sign out</button></form><span>Imad Salamah</span></footer>
    </main><script nonce="${nonce}">${client}</script></body></html>`;
}
