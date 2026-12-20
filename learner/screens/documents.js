import * as api from '../api.js';
import { ic, esc, toast, $, $$, reduce } from '../ui.js';

const BADGE = { verified: ['ok', ic.check, 'Verified'], uploaded: ['info', ic.clock, 'Uploaded · awaiting check'], pending: ['warn', ic.warn, 'Pending'] };
const FILE = { aadhaar: 'aadhaar-card.pdf', address: 'address-proof.jpg', photos: 'passport-photos.jpg' };

export default {
  title: 'Documents',
  render() {
    const st = api.getJourney(), got = st.docs.filter((d) => d.status !== 'pending').length, ver = st.docs.filter((d) => d.status === 'verified').length;
    const html = `<div class="head"><h1 class="h1">Documents</h1><span class="chip chip--big">${got} of ${st.docs.length} received</span></div>
      <p class="muted">${ver} verified. Upload once and we keep it for your licence forms.</p>
      <ul class="docs">${st.docs.map((d) => { const [k, i, t] = BADGE[d.status]; return `<li class="card doc" data-id="${d.id}"><div class="doc__a"><span class="doc__i">${ic.docs}</span><div><b>${esc(d.name)}</b><em class="badge badge--${k}">${i} ${t}</em>${d.file ? `<small class="muted">${esc(d.file)}</small>` : ''}</div></div>
        ${d.status === 'verified' && !st.realFor ? '<span class="doc__ok">' + ic.check + '</span>' : `<button class="btn btn--ghost" data-up="${d.id}">${ic.upload} ${d.status === 'pending' ? 'Upload' : 'Replace'}</button>`}
        <div class="upl" hidden><div class="bar"><i></i></div><small></small></div></li>`; }).join('')}</ul>`;
    return {
      html,
      mount(el, { refresh }) {
        if (st.realFor) {   // a real account: choose a real file and save it to the database
          const pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/jpeg,image/png,application/pdf'; pick.hidden = true; el.appendChild(pick);
          let cur = null;
          el.addEventListener('click', (e) => { const b = e.target.closest('[data-up]'); if (!b || b.disabled) return; cur = b; pick.value = ''; pick.click(); });
          pick.addEventListener('change', async () => {
            const f = pick.files && pick.files[0]; if (!f || !cur) return;
            const b = cur, row = b.closest('.doc'), u = $('.upl', row), bar = $('.bar i', u), small = $('small', u);
            b.disabled = true; u.hidden = false; bar.style.width = '35%'; small.textContent = `Uploading ${f.name}...`;
            let r; try { r = await api.uploadDocumentFile(b.dataset.up, f); } catch (err) { r = { ok: false, msg: 'Upload failed. Try again.' }; }
            if (r.ok) { bar.style.width = '100%'; small.textContent = 'Done'; toast(r.replaced ? 'Document replaced' : 'Document uploaded'); refresh({ keep: true }); }
            else { b.disabled = false; u.hidden = true; toast(r.msg || 'Upload failed. Try again.', 'bad'); }
          });
          return;
        }
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-up]'); if (!b || b.disabled) return;
          const row = b.closest('.doc'), u = $('.upl', row), bar = $('.bar i', u), small = $('small', u), id = b.dataset.up;
          b.disabled = true; u.hidden = false; small.textContent = `Uploading ${FILE[id]}...`;
          const t0 = performance.now(), D = reduce ? 10 : 1200;
          const tick = (t) => {
            const k = Math.min(1, (t - t0) / D); bar.style.width = k * 100 + '%'; small.textContent = k < 1 ? `Uploading ${FILE[id]}... ${Math.round(k * 100)}%` : 'Done';
            if (k < 1) return requestAnimationFrame(tick);
            try { api.uploadDocument(id); toast('Document uploaded'); refresh({ keep: true }); } catch (err) { b.disabled = false; toast('Upload failed. Retry.', 'bad'); }
          };
          requestAnimationFrame(tick);
        });
      },
    };
  },
};
