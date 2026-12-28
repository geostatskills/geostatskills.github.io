/**
 * GeoStat Institute of Skills — Native Firebase Inquiry & Enrollment Form
 * Saves visitor inquiries & course/workshop admissions directly to Cloud Firestore (`inquiries`).
 */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getFirestore,
  collection,
  addDoc,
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

const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
const db = getFirestore(app);

function preselectTopicFromQuery(form) {
  const select = form.querySelector('select[name="topic"]');
  if (!select) return;
  const params = new URLSearchParams(window.location.search);
  const requested = (params.get('topic') || params.get('course') || '').trim().toLowerCase();
  if (!requested) return;

  for (const opt of select.options) {
    const val = opt.value.toLowerCase();
    const txt = opt.textContent.toLowerCase();
    if (val === requested || txt.includes(requested) || val.includes(requested)) {
      select.value = opt.value;
      return;
    }
  }
}

function showStatus(statusEl, type, htmlMessage) {
  if (!statusEl) return;
  statusEl.hidden = false;
  statusEl.className = `inquiry-status inquiry-status-${type}`;
  statusEl.innerHTML = htmlMessage;
}

function attachInquiryForm(form) {
  preselectTopicFromQuery(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const statusEl = form.querySelector('.inquiry-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : 'Submit Inquiry';

    // Honeypot anti-spam check
    const trap = form.querySelector('input[name="website_url"]');
    if (trap && trap.value.trim() !== '') {
      showStatus(
        statusEl,
        'success',
        '<strong>Thank you!</strong> Your inquiry has been received.'
      );
      form.reset();
      return;
    }

    const name = (form.querySelector('[name="name"]')?.value || '').trim();
    const email = (form.querySelector('[name="email"]')?.value || '').trim().toLowerCase();
    const phone = (form.querySelector('[name="phone"]')?.value || '').trim();
    const topic = (form.querySelector('[name="topic"]')?.value || 'General Inquiry').trim();
    const message = (form.querySelector('[name="message"]')?.value || '').trim();

    if (!name || name.length < 2) {
      showStatus(statusEl, 'error', 'Please enter your full name.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showStatus(statusEl, 'error', 'Please enter a valid email address.');
      return;
    }
    if (phone && phone.length > 30) {
      showStatus(statusEl, 'error', 'Please enter a valid phone / WhatsApp number.');
      return;
    }
    if (message.length > 2000) {
      showStatus(statusEl, 'error', 'Message must be 2,000 characters or fewer.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';
    }
    if (statusEl) statusEl.hidden = true;

    try {
      await addDoc(collection(db, 'inquiries'), {
        name: name.slice(0, 120),
        email: email.slice(0, 180),
        phone: phone.slice(0, 30),
        topic: topic.slice(0, 120),
        message: message.slice(0, 2000),
        sourcePage: window.location.pathname.split('/').pop() || 'index.html',
        status: 'new',
        createdAt: serverTimestamp(),
      });

      form.reset();
      showStatus(
        statusEl,
        'success',
        '<strong>Thank you! Your inquiry has been submitted.</strong><br>Our team at GeoStat Institute of Skills will contact you shortly via email or WhatsApp.'
      );
    } catch (err) {
      console.error('Failed to save inquiry:', err);
      showStatus(
        statusEl,
        'error',
        'Sorry, we could not submit your inquiry right now. Please try again or email us at <a href="mailto:geostat.skills@gmail.com">geostat.skills@gmail.com</a>.'
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('form.geostat-inquiry-form').forEach(attachInquiryForm);
});
