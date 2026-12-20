/* "Parent link": the office makes a private, live progress page for a learner's parent and shares it by WhatsApp, email or copy. */
import * as SYNC from '../../sync.js';
import { ic, esc, $, toast, sheet } from '../ashared.js';

const msgFor = (name, url) => `Hello, this is FirstGear Driving School, Pune. Here is the live progress report for ${name}: ${url}\nIt shows the lessons done, the instructor's remarks and the next steps, and it updates after every lesson. Please keep this link private.`;

export function openParentLink(l) {
  const s = sheet({ title: `Parent link for ${l.name}`, html: '<div id="plBody"><p class="muted">Making the link...</p></div>' });
  const body = $('#plBody', s.el);
  const show = async (renew) => {
    body.innerHTML = '<p class="muted">Making the link...</p>';
    const r = await SYNC.parentLink(l.id, renew);
    if (!r.ok) { body.innerHTML = `<p class="field__err" role="alert">${esc(r.msg)}</p><div class="sheet__btns"><button class="btn btn--ghost" data-x>Close</button></div>`; return; }
    const text = msgFor(l.name, r.url);
    body.innerHTML = `<p class="muted small">Send this to ${l.parent ? esc(l.parent) : 'the parent'}. They open it on any phone with no login. It shows the lessons done, every instructor remark, the rating, test readiness, the licence steps and the fee balance, and it <b>updates by itself</b> after each lesson.</p>
      <label class="field"><span>Private link</span><input id="plUrl" readonly value="${esc(r.url)}" onclick="this.select()"></label>
      <div class="sheet__btns" style="flex-wrap:wrap">
        <button class="btn btn--primary" id="plCopy">Copy link</button>
        <a class="btn btn--ghost" id="plWa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">${ic.wa || ''}WhatsApp</a>
        <a class="btn btn--ghost" id="plMail" href="mailto:?subject=${encodeURIComponent(l.name + ': driving progress report')}&body=${encodeURIComponent(text)}">${ic.chat || ''}Email</a>
        <a class="btn btn--ghost" id="plOpen" target="_blank" rel="noopener" href="${esc(r.url)}">Preview</a></div>
      <p class="muted small" style="margin-top:14px">Shared by mistake? <button class="btn btn--ghost btn--sm" id="plNew">Make a new link</button> The old link stops working at once.</p>`;
    $('#plCopy', body).addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.url); } catch (e) { $('#plUrl', body).select(); document.execCommand && document.execCommand('copy'); } toast('Link copied', 'ok'); });
    $('#plNew', body).addEventListener('click', () => { if (confirm('Make a new link? The old one will stop working.')) show(true); });
  };
  show(false);
}
