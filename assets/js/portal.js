// GeoStat Institute of Skills - Student Portal & Content Repository (Firebase)
// ---------------------------------------------------------------------------
// STEP 1: Paste your Firebase Web App config from:
//         Firebase Console -> Project Settings -> Your apps -> Web app
// STEP 2: Add "geostatskills.github.io" to:
//         Firebase Console -> Authentication -> Settings -> Authorized domains
// STEP 3: Paste firestore.rules into:
//         Firebase Console -> Firestore Database -> Rules -> Publish

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  orderBy,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyD38G6wKD2KLSGnJa_0eOuXMiknmbyHgxQ',
  authDomain: 'geostat-26.firebaseapp.com',
  projectId: 'geostat-26',
  storageBucket: 'geostat-26.firebasestorage.app',
  messagingSenderId: '332480127505',
  appId: '1:332480127505:web:c48718b158593321b007b0',
  measurementId: 'G-65RNMXD1R7',
};

const ADMIN_EMAILS = ['geostat.skills@gmail.com'];

const isConfigured =
  FIREBASE_CONFIG.apiKey &&
  !FIREBASE_CONFIG.apiKey.startsWith('REPLACE_WITH_');

const el = (id) => document.getElementById(id);

const showView = (viewId) => {
  ['portal-setup', 'portal-login', 'portal-dashboard'].forEach((id) => {
    const node = el(id);
    if (node) node.hidden = id !== viewId;
  });
};

const setToast = (msg, isError = false) => {
  const toast = el('portal-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.toggle('is-error', isError);
  toast.classList.add('show');
  clearTimeout(window.__portalToastTimer);
  window.__portalToastTimer = setTimeout(() => toast.classList.remove('show'), 3600);
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function safeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
  } catch (_) {}
  return '#';
}

const ROMAN_MAP = {
  I: 1, II: 2, III: 3, IV: 4, V: 5,
  VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  XI: 11, XII: 12,
};

const DEFAULT_UNITS_PAPER_2 = [
  'Important Books',
  'Unit I: Geomorphology',
  'Unit II: Climatology',
  'Unit III: Oceanography',
  'Unit IV: Geography of Environment',
  'Unit V: Population and Settlement Geography',
  'Unit VI: Geography of Economic Activities and Regional Development',
  'Unit VII: Cultural, Social and Political Geography',
  'Unit VIII: Geographic Thought',
  'Unit IX: Geographical Techniques',
  'Unit X: Geography of India',
  'PYQs & Full-Length Mock Tests',
];

const DEFAULT_UNITS_PAPER_1 = [
  'Important Books',
  'Unit I: Teaching Aptitude',
  'Unit II: Research Aptitude',
  'Unit III: Comprehension',
  'Unit IV: Communication',
  'Unit V: Mathematical Reasoning and Aptitude',
  'Unit VI: Logical Reasoning',
  'Unit VII: Data Interpretation',
  'Unit VIII: Information and Communication Technology (ICT)',
  'Unit IX: People, Development and Environment',
  'Unit X: Higher Education System',
  'PYQs & Full-Length Mock Tests',
];

const getExpectedUnits = (batch) => {
  if (Array.isArray(batch?.units) && batch.units.length > 0) return batch.units;
  const hay = `${batch?.title || ''} ${batch?.category || ''}`.toLowerCase();
  if (hay.includes('paper 2') || hay.includes('paper ii') || hay.includes('geography')) {
    if (hay.includes('ugc net') || hay.includes('net')) return DEFAULT_UNITS_PAPER_2;
  }
  if (hay.includes('paper 1') || hay.includes('paper i')) {
    if (hay.includes('ugc net') || hay.includes('net')) return DEFAULT_UNITS_PAPER_1;
  }
  return [];
};

const getUnitSortKey = (unitName) => {
  const lower = (unitName || '').toLowerCase();
  if (lower.includes('important book') || lower.includes('syllabus') || lower.includes('reference book')) return 0;
  const romanMatch = unitName.match(/\bunit\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b/i);
  if (romanMatch) return 10 + (ROMAN_MAP[romanMatch[1].toUpperCase()] || 50);
  const numMatch = unitName.match(/\bunit\s+(\d+)\b/i);
  if (numMatch) return 10 + parseInt(numMatch[1], 10);
  if (lower.includes('pyq') || lower.includes('mock') || lower.includes('test')) return 900;
  if (lower.includes('other') || lower.includes('general')) return 950;
  return 500;
};

const formatDate = (ts) => {
  if (!ts) return 'Just now';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

if (!isConfigured) {
  showView('portal-setup');
} else {
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const provider = new GoogleAuthProvider();

  let currentUser = null;
  let isAdmin = false;
  let batches = [];
  let selectedBatchId = null;

  const signInBtn = el('google-signin-btn');
  const signOutBtn = el('portal-signout-btn');

  signInBtn?.addEventListener('click', async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      setToast(`Sign-in failed: ${err.message}`, true);
    }
  });

  signOutBtn?.addEventListener('click', async () => {
    await signOut(auth);
  });

  const loadBatches = async () => {
    const email = (currentUser?.email || '').toLowerCase();
    try {
      let snap;
      if (isAdmin) {
        snap = await getDocs(collection(db, 'batches'));
      } else {
        snap = await getDocs(
          query(collection(db, 'batches'), where('allowedEmails', 'array-contains', email))
        );
      }

      batches = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.title || '').localeCompare(b.title || ''));

      if (!selectedBatchId || !batches.some((b) => b.id === selectedBatchId)) {
        selectedBatchId = batches[0]?.id || null;
      }

      renderBatchList();
      renderAdminBatchSelects();
      if (selectedBatchId) {
        await loadBatchContent(selectedBatchId);
      } else {
        el('batch-content-area').innerHTML = `
          <div class="portal-empty">
            <h3>No Enrolled Batches Yet</h3>
            <p>You are signed in as <strong>${escapeHtml(email)}</strong>, but this email hasn’t been added to a batch yet.</p>
            <div class="btn-row">
              <a href="courses.html" class="btn btn-primary btn-sm">Browse Courses →</a>
              <a href="mailto:geostat.skills@gmail.com?subject=Student%20Portal%20Access%20Request" class="btn btn-secondary btn-sm">Request Access</a>
            </div>
          </div>
        `;
      }
    } catch (err) {
      setToast(`Could not load batches: ${err.message}`, true);
    }
  };

  const renderBatchList = () => {
    const list = el('batch-list');
    if (!list) return;
    if (batches.length === 0) {
      list.innerHTML = `<p class="portal-muted">No batches available.</p>`;
      return;
    }

    list.innerHTML = batches
      .map(
        (b) => `
        <button type="button" class="batch-nav-btn ${b.id === selectedBatchId ? 'active' : ''}" data-batch-id="${escapeHtml(b.id)}">
          <span class="batch-nav-cat">${escapeHtml(b.category || 'Batch')}</span>
          <strong>${escapeHtml(b.title)}</strong>
          ${isAdmin ? `<small>${(b.allowedEmails || []).length} student(s)</small>` : ''}
        </button>
      `
      )
      .join('');

    list.querySelectorAll('[data-batch-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        selectedBatchId = btn.getAttribute('data-batch-id');
        renderBatchList();
        await loadBatchContent(selectedBatchId);
      });
    });
  };

  const renderAdminBatchSelects = () => {
    if (!isAdmin) return;
    const options = batches
      .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.title)}</option>`)
      .join('');
    ['admin-mat-batch', 'admin-ann-batch', 'admin-stu-batch'].forEach((id) => {
      const sel = el(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = options || `<option value="">Create a batch first</option>`;
      if (prev && batches.some((b) => b.id === prev)) sel.value = prev;
      else if (selectedBatchId) sel.value = selectedBatchId;
    });
  };

  const loadBatchContent = async (batchId) => {
    const batch = batches.find((b) => b.id === batchId);
    const area = el('batch-content-area');
    if (!batch || !area) return;

    area.innerHTML = `<p class="portal-muted">Loading classroom content...</p>`;

    try {
      const [matSnap, annSnap] = await Promise.all([
        getDocs(query(collection(db, 'batches', batchId, 'materials'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'batches', batchId, 'announcements'), orderBy('createdAt', 'desc'))),
      ]);

      const materials = matSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const announcements = annSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const meetBtn = batch.meetLink
        ? `<a href="${escapeHtml(safeHttpUrl(batch.meetLink))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Join Live Class (Google Meet) ↗</a>`
        : '';

      const adminDeleteBatchBtn = isAdmin
        ? `<button type="button" class="btn btn-secondary btn-sm" id="delete-current-batch">Delete Batch</button>`
        : '';

      const annHtml = announcements.length
        ? announcements
            .map(
              (a) => `
              <div class="portal-item">
                <div class="portal-item-top">
                  <div>
                    <span class="pill pill-crimson">Announcement</span>
                    <h4>${escapeHtml(a.title)}</h4>
                  </div>
                  <span class="portal-date">${formatDate(a.createdAt)}</span>
                </div>
                <p>${escapeHtml(a.body)}</p>
                <div class="portal-item-actions">
                  ${a.link ? `<a href="${escapeHtml(safeHttpUrl(a.link))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open Link ↗</a>` : ''}
                  ${isAdmin ? `<button type="button" class="comment-delete" data-del-ann="${escapeHtml(a.id)}">Delete</button>` : ''}
                </div>
              </div>
            `
            )
            .join('')
        : `<p class="portal-muted">No announcements posted yet.</p>`;

      const grouped = new Map();
      getExpectedUnits(batch).forEach((u) => {
        if (!grouped.has(u)) grouped.set(u, []);
      });
      materials.forEach((m) => {
        const key = (m.unit || '').trim() || 'General Materials';
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(m);
      });

      const sortedUnits = Array.from(grouped.keys()).sort((a, b) => {
        const ka = getUnitSortKey(a);
        const kb = getUnitSortKey(b);
        if (ka !== kb) return ka - kb;
        return a.localeCompare(b);
      });

      const renderMaterialCard = (m) => `
        <div class="portal-item">
          <div class="portal-item-top">
            <div>
              <span class="pill">${escapeHtml(m.type || 'Material')}</span>
              <h4>${escapeHtml(m.title)}</h4>
            </div>
            <span class="portal-date">${formatDate(m.createdAt)}</span>
          </div>
          ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
          <div class="portal-item-actions">
            <a href="${escapeHtml(safeHttpUrl(m.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open Resource ↗</a>
            ${isAdmin ? `<button type="button" class="comment-delete" data-del-mat="${escapeHtml(m.id)}">Delete</button>` : ''}
          </div>
        </div>
      `;

      const matHtml = sortedUnits.length
        ? sortedUnits
            .map((unitName) => {
              const items = grouped.get(unitName) || [];
              items.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
              const adminAddBtn = isAdmin
                ? `<button type="button" class="btn btn-secondary btn-sm unit-upload-btn" data-upload-unit="${escapeHtml(unitName)}">+ Upload Material</button>`
                : '';

              const bodyHtml = items.length
                ? items.map(renderMaterialCard).join('')
                : `<div class="unit-empty-box">
                    <span>No materials uploaded for this unit yet.${isAdmin ? ' Click "+ Upload Material" to add notes, videos, or tests.' : ' Check back soon!'}</span>
                    ${adminAddBtn}
                  </div>`;

              return `
                <section class="unit-group">
                  <div class="unit-group-header">
                    <h4 class="unit-group-title">
                      ${escapeHtml(unitName)}
                      <span class="unit-count-pill">${items.length}</span>
                    </h4>
                    ${items.length && isAdmin ? adminAddBtn : ''}
                  </div>
                  <div class="unit-group-body">${bodyHtml}</div>
                </section>
              `;
            })
            .join('')
        : `<p class="portal-muted">No study materials added yet.</p>`;

      const studentsHtml = isAdmin
        ? `
          <div class="portal-section">
            <h3>Enrolled Students (${(batch.allowedEmails || []).length})</h3>
            ${
              (batch.allowedEmails || []).length
                ? `<div class="student-chips">
                    ${(batch.allowedEmails || [])
                      .map(
                        (em) => `
                        <span class="student-chip">
                          ${escapeHtml(em)}
                          <button type="button" aria-label="Remove ${escapeHtml(em)}" data-remove-email="${escapeHtml(em)}">×</button>
                        </span>
                      `
                      )
                      .join('')}
                  </div>`
                : `<p class="portal-muted">No students enrolled yet. Add student emails in the Admin Panel below.</p>`
            }
          </div>
        `
        : '';

      area.innerHTML = `
        <div class="batch-detail-header">
          <div>
            <span class="pill pill-crimson">${escapeHtml(batch.category || 'Enrolled Batch')}</span>
            <h2>${escapeHtml(batch.title)}</h2>
            ${batch.description ? `<p>${escapeHtml(batch.description)}</p>` : ''}
          </div>
          <div class="batch-detail-actions">
            ${meetBtn}
            ${adminDeleteBatchBtn}
          </div>
        </div>

        <div class="portal-section">
          <h3>Announcements (${announcements.length})</h3>
          <div class="portal-items-list">${annHtml}</div>
        </div>

        <div class="portal-section">
          <h3>Study Materials &amp; Content Repository (${materials.length})</h3>
          <div class="portal-items-list">${matHtml}</div>
        </div>

        ${studentsHtml}
      `;

      // Admin action bindings
      if (isAdmin) {
        area.querySelector('#delete-current-batch')?.addEventListener('click', async () => {
          if (!confirm(`Delete batch "${batch.title}"? This removes the batch listing.`)) return;
          try {
            await deleteDoc(doc(db, 'batches', batchId));
            setToast('Batch deleted.');
            selectedBatchId = null;
            await loadBatches();
          } catch (err) {
            setToast(`Failed to delete batch: ${err.message}`, true);
          }
        });

        area.querySelectorAll('[data-del-ann]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await deleteDoc(doc(db, 'batches', batchId, 'announcements', btn.dataset.delAnn));
              setToast('Announcement removed.');
              await loadBatchContent(batchId);
            } catch (err) {
              console.error(err);
              setToast('Action failed. Please try again.', true);
            }
          });
        });

        area.querySelectorAll('[data-del-mat]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await deleteDoc(doc(db, 'batches', batchId, 'materials', btn.dataset.delMat));
              setToast('Material removed.');
              await loadBatchContent(batchId);
            } catch (err) {
              console.error(err);
              setToast('Action failed. Please try again.', true);
            }
          });
        });

        area.querySelectorAll('[data-upload-unit]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const unitName = btn.getAttribute('data-upload-unit');
            const batchSel = el('admin-mat-batch');
            const unitInput = el('admin-mat-unit');
            const titleInput = el('admin-mat-title');
            const matForm = el('admin-mat-form');
            if (batchSel) batchSel.value = batchId;
            if (unitInput) unitInput.value = unitName;
            if (matForm) {
              matForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            setTimeout(() => titleInput?.focus(), 250);
          });
        });

        area.querySelectorAll('[data-remove-email]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const email = btn.dataset.removeEmail;
            try {
              await updateDoc(doc(db, 'batches', batchId), {
                allowedEmails: arrayRemove(email),
              });
              setToast(`Removed ${email}`);
              await loadBatches();
            } catch (err) {
              console.error(err);
              setToast('Action failed. Please try again.', true);
            }
          });
        });
      }
    } catch (err) {
      area.innerHTML = `<p class="portal-muted">Unable to load content: ${escapeHtml(err.message)}</p>`;
    }
  };

  // Admin form handlers
  el('admin-batch-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = el('admin-batch-title').value.trim();
    const category = el('admin-batch-cat').value.trim();
    const meetLink = el('admin-batch-meet').value.trim();
    const description = el('admin-batch-desc').value.trim();
    if (!title) return;

    try {
      const ref = await addDoc(collection(db, 'batches'), {
        title,
        category: category || 'Batch',
        meetLink,
        description,
        allowedEmails: [],
        createdAt: serverTimestamp(),
      });
      e.target.reset();
      selectedBatchId = ref.id;
      setToast('Batch created!');
      await loadBatches();
    } catch (err) {
      setToast(`Error: ${err.message}`, true);
    }
  });

  el('admin-mat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const batchId = el('admin-mat-batch').value;
    const title = el('admin-mat-title').value.trim();
    const type = el('admin-mat-type').value;
    const unit = el('admin-mat-unit').value.trim();
    const url = el('admin-mat-url').value.trim();
    const description = el('admin-mat-desc').value.trim();
    if (!batchId || !title || !url) return;

    try {
      await addDoc(collection(db, 'batches', batchId, 'materials'), {
        title,
        type,
        unit,
        url,
        description,
        createdAt: serverTimestamp(),
      });
      e.target.reset();
      el('admin-mat-batch').value = batchId;
      selectedBatchId = batchId;
      setToast('Material added to repository!');
      await loadBatchContent(batchId);
    } catch (err) {
      setToast(`Error: ${err.message}`, true);
    }
  });

  el('admin-ann-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const batchId = el('admin-ann-batch').value;
    const title = el('admin-ann-title').value.trim();
    const body = el('admin-ann-body').value.trim();
    const link = el('admin-ann-link').value.trim();
    if (!batchId || !title || !body) return;

    try {
      await addDoc(collection(db, 'batches', batchId, 'announcements'), {
        title,
        body,
        link,
        createdAt: serverTimestamp(),
      });
      e.target.reset();
      el('admin-ann-batch').value = batchId;
      selectedBatchId = batchId;
      setToast('Announcement posted!');
      await loadBatchContent(batchId);
    } catch (err) {
      setToast(`Error: ${err.message}`, true);
    }
  });

  el('admin-stu-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const batchId = el('admin-stu-batch').value;
    const email = el('admin-stu-email').value.trim().toLowerCase();
    if (!batchId || !email) return;

    try {
      await updateDoc(doc(db, 'batches', batchId), {
        allowedEmails: arrayUnion(email),
      });
      el('admin-stu-email').value = '';
      selectedBatchId = batchId;
      setToast(`Enrolled ${email}!`);
      await loadBatches();
    } catch (err) {
      setToast(`Error: ${err.message}`, true);
    }
  });

  // Admin Inquiries & Admissions Inbox
  let allInquiries = [];
  let inqFilter = 'all';

  const renderInquiries = () => {
    const list = el('inquiries-list');
    const badge = el('inq-new-count');
    const newCount = allInquiries.filter((i) => (i.status || 'new') === 'new').length;
    if (badge) badge.textContent = `${newCount} new`;
    if (!list) return;

    const visible = allInquiries.filter((i) => {
      const st = i.status || 'new';
      if (inqFilter === 'new') return st === 'new';
      if (inqFilter === 'contacted') return st === 'contacted';
      return true;
    });

    if (visible.length === 0) {
      list.innerHTML = `<p style="padding:1rem;margin:0;color:var(--muted);">No inquiries match this filter.</p>`;
      return;
    }

    const rows = visible
      .map((inq) => {
        const st = inq.status === 'contacted' ? 'contacted' : 'new';
        const badgeClass = st === 'contacted' ? 'inq-badge-contacted' : 'inq-badge-new';
        const toggleLabel = st === 'contacted' ? 'Reopen' : 'Mark Contacted';
        const nextStatus = st === 'contacted' ? 'new' : 'contacted';
        const contactParts = [];
        if (inq.email) {
          contactParts.push(
            `<a href="mailto:${escapeHtml(inq.email)}">${escapeHtml(inq.email)}</a>`
          );
        }
        if (inq.phone) {
          contactParts.push(`<span>${escapeHtml(inq.phone)}</span>`);
        }
        return `
          <tr>
            <td style="white-space:nowrap;">${escapeHtml(formatDate(inq.createdAt))}</td>
            <td><strong>${escapeHtml(inq.name || '—')}</strong></td>
            <td>${contactParts.join('<br>') || '—'}</td>
            <td>${escapeHtml(inq.topic || 'General Inquiry')}</td>
            <td style="min-width:200px;white-space:pre-wrap;">${escapeHtml(inq.message || '—')}</td>
            <td><span class="inq-badge ${badgeClass}">${escapeHtml(st)}</span></td>
            <td>
              <div class="inq-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-inq-toggle="${escapeHtml(inq.id)}" data-next-status="${nextStatus}">${toggleLabel}</button>
                <button type="button" class="comment-delete" data-inq-del="${escapeHtml(inq.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    list.innerHTML = `
      <table class="inquiries-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Name</th>
            <th>Contact</th>
            <th>Topic</th>
            <th>Message</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  };

  const loadInquiries = async () => {
    if (!isAdmin) return;
    const list = el('inquiries-list');
    if (list) list.innerHTML = `<p style="padding:1rem;margin:0;color:var(--muted);">Loading inquiries...</p>`;
    try {
      const snap = await getDocs(
        query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'))
      );
      allInquiries = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderInquiries();
    } catch (err) {
      if (list) {
        list.innerHTML = `<p style="padding:1rem;margin:0;color:var(--muted);">Unable to load inquiries: ${escapeHtml(err.message)}</p>`;
      }
      setToast(`Could not load inquiries: ${err.message}`, true);
    }
  };

  document.querySelectorAll('.inq-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      inqFilter = btn.getAttribute('data-filter') || 'all';
      document.querySelectorAll('.inq-filter-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderInquiries();
    });
  });

  el('inq-refresh-btn')?.addEventListener('click', () => loadInquiries());

  el('inq-export-csv-btn')?.addEventListener('click', () => {
    if (!allInquiries.length) {
      setToast('No inquiries to export.', true);
      return;
    }
    const csvCell = (val) => {
      let s = String(val ?? '');
      if (/^[=+\-@\t\r]/.test(s)) {
        s = "'" + s;
      }
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = ['Date', 'Name', 'Email', 'Phone', 'Topic', 'Message', 'Source Page', 'Status'];
    const lines = [
      header.map(csvCell).join(','),
      ...allInquiries.map((i) =>
        [
          formatDate(i.createdAt),
          i.name || '',
          i.email || '',
          i.phone || '',
          i.topic || '',
          i.message || '',
          i.sourcePage || '',
          i.status || 'new',
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'geostat-inquiries.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setToast('Exported geostat-inquiries.csv');
  });

  el('inquiries-list')?.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('[data-inq-toggle]');
    if (toggleBtn) {
      const id = toggleBtn.getAttribute('data-inq-toggle');
      const nextStatus = toggleBtn.getAttribute('data-next-status');
      try {
        await updateDoc(doc(db, 'inquiries', id), { status: nextStatus });
        const item = allInquiries.find((i) => i.id === id);
        if (item) item.status = nextStatus;
        renderInquiries();
        setToast(`Inquiry marked as ${nextStatus}.`);
      } catch (err) {
        setToast(`Failed to update inquiry: ${err.message}`, true);
      }
      return;
    }

    const delBtn = e.target.closest('[data-inq-del]');
    if (delBtn) {
      const id = delBtn.getAttribute('data-inq-del');
      if (!confirm('Delete this inquiry permanently?')) return;
      try {
        await deleteDoc(doc(db, 'inquiries', id));
        allInquiries = allInquiries.filter((i) => i.id !== id);
        renderInquiries();
        setToast('Inquiry deleted.');
      } catch (err) {
        setToast(`Failed to delete inquiry: ${err.message}`, true);
      }
    }
  });

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) {
      showView('portal-login');
      return;
    }

    isAdmin = user.emailVerified === true && ADMIN_EMAILS.includes((user.email || '').toLowerCase());
    el('portal-user-name').textContent = user.displayName || 'Student';
    el('portal-user-email').textContent = user.email || '';
    const avatar = el('portal-user-avatar');
    if (avatar) {
      avatar.src = user.photoURL || 'assets/img/logo-icon.png';
    }
    el('portal-admin-badge').hidden = !isAdmin;
    el('admin-panel').hidden = !isAdmin;

    showView('portal-dashboard');
    await loadBatches();
    if (isAdmin) {
      await loadInquiries();
    }
  });
}
