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
        ? `<a href="${escapeHtml(batch.meetLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Join Live Class (Google Meet) ↗</a>`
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
                  ${a.link ? `<a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open Link ↗</a>` : ''}
                  ${isAdmin ? `<button type="button" class="comment-delete" data-del-ann="${escapeHtml(a.id)}">Delete</button>` : ''}
                </div>
              </div>
            `
            )
            .join('')
        : `<p class="portal-muted">No announcements posted yet.</p>`;

      const matHtml = materials.length
        ? materials
            .map(
              (m) => `
              <div class="portal-item">
                <div class="portal-item-top">
                  <div>
                    <span class="pill">${escapeHtml(m.type || 'Material')}</span>
                    ${m.unit ? `<span class="portal-unit">${escapeHtml(m.unit)}</span>` : ''}
                    <h4>${escapeHtml(m.title)}</h4>
                  </div>
                  <span class="portal-date">${formatDate(m.createdAt)}</span>
                </div>
                ${m.description ? `<p>${escapeHtml(m.description)}</p>` : ''}
                <div class="portal-item-actions">
                  <a href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open Resource ↗</a>
                  ${isAdmin ? `<button type="button" class="comment-delete" data-del-mat="${escapeHtml(m.id)}">Delete</button>` : ''}
                </div>
              </div>
            `
            )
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
            await deleteDoc(doc(db, 'batches', batchId, 'announcements', btn.dataset.delAnn));
            setToast('Announcement removed.');
            await loadBatchContent(batchId);
          });
        });

        area.querySelectorAll('[data-del-mat]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await deleteDoc(doc(db, 'batches', batchId, 'materials', btn.dataset.delMat));
            setToast('Material removed.');
            await loadBatchContent(batchId);
          });
        });

        area.querySelectorAll('[data-remove-email]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const email = btn.dataset.removeEmail;
            await updateDoc(doc(db, 'batches', batchId), {
              allowedEmails: arrayRemove(email),
            });
            setToast(`Removed ${email}`);
            await loadBatches();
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

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) {
      showView('portal-login');
      return;
    }

    isAdmin = ADMIN_EMAILS.includes((user.email || '').toLowerCase());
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
  });
}
