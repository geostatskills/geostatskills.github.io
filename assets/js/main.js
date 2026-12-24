// GeoStat Institute of Skills - Shared interactions

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Demo Form Drawer Toggle (Home page)
  const demoDrawer = document.getElementById('demo-form-box');
  document.querySelectorAll('[data-toggle-demo]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!demoDrawer) return;
      const isOpen = demoDrawer.classList.toggle('open');
      if (isOpen) {
        demoDrawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // 3. Category Filters (Workshops & Courses pages)
  document.querySelectorAll('.filter-bar').forEach((bar) => {
    const buttons = bar.querySelectorAll('.filter-btn');
    const targetId = bar.getAttribute('data-filter-target');
    const container = targetId ? document.getElementById(targetId) : document;
    const cards = container.querySelectorAll('[data-cat]');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-filter');

        buttons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        cards.forEach((card) => {
          const cat = card.getAttribute('data-cat');
          if (selected === 'all' || cat === selected) {
            card.classList.remove('hidden');
          } else {
            card.classList.add('hidden');
          }
        });
      });
    });
  });

  // 4. FAQ Accordion (Contact page)
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // 5. Public Total Visitors Badge (Footer across all pages)
  const footerInner = document.querySelector('.footer-inner');
  if (footerInner && !footerInner.querySelector('.visitor-counter')) {
    const counterWrap = document.createElement('div');
    counterWrap.className = 'visitor-counter';
    counterWrap.setAttribute('aria-label', 'Total website visitors');

    const img = document.createElement('img');
    img.src = 'https://hits.sh/geostatskills.github.io.svg?style=flat-square&label=Total%20Visitors&color=8E1B22&labelColor=2A0C0E';
    img.alt = 'Total Visitors Counter';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      counterWrap.style.display = 'none';
    });

    counterWrap.appendChild(img);
    footerInner.appendChild(counterWrap);
  }

  // 6. Like, Dislike & Comment Section on every blog article page
  const articleCard = document.querySelector('article.article-card');
  if (articleCard && !articleCard.querySelector('.blog-feedback')) {
    const pageSlug = (window.location.pathname.split('/').pop() || 'blog').replace(/[^a-z0-9_-]/gi, '_');
    const storageKeyReactions = `geostat_reactions_${pageSlug}`;
    const storageKeyComments = `geostat_comments_${pageSlug}`;

    const readJson = (key, fallback) => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };

    const writeJson = (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore storage errors (e.g., private mode)
      }
    };

    const reactionState = readJson(storageKeyReactions, { likes: 0, dislikes: 0, vote: null });
    let comments = readJson(storageKeyComments, []);

    const feedback = document.createElement('section');
    feedback.className = 'blog-feedback';
    feedback.setAttribute('aria-label', 'Article feedback and comments');

    // Reactions bar
    const reactionsBar = document.createElement('div');
    reactionsBar.className = 'reactions-bar';
    reactionsBar.innerHTML = `
      <p class="reactions-label">
        Was this article helpful?
        <span>Share a quick reaction to support more free guides.</span>
      </p>
      <div class="reactions-actions">
        <button type="button" class="reaction-btn" data-reaction="like" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
          </svg>
          Like <span class="reaction-count" data-count="like">0</span>
        </button>
        <button type="button" class="reaction-btn" data-reaction="dislike" aria-pressed="false">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path>
          </svg>
          Dislike <span class="reaction-count" data-count="dislike">0</span>
        </button>
      </div>
    `;

    const likeBtn = reactionsBar.querySelector('[data-reaction="like"]');
    const dislikeBtn = reactionsBar.querySelector('[data-reaction="dislike"]');
    const likeCountEl = reactionsBar.querySelector('[data-count="like"]');
    const dislikeCountEl = reactionsBar.querySelector('[data-count="dislike"]');

    const renderReactions = () => {
      likeCountEl.textContent = String(reactionState.likes);
      dislikeCountEl.textContent = String(reactionState.dislikes);
      likeBtn.classList.toggle('active-like', reactionState.vote === 'like');
      dislikeBtn.classList.toggle('active-dislike', reactionState.vote === 'dislike');
      likeBtn.setAttribute('aria-pressed', String(reactionState.vote === 'like'));
      dislikeBtn.setAttribute('aria-pressed', String(reactionState.vote === 'dislike'));
    };

    const handleVote = (type) => {
      if (reactionState.vote === type) {
        reactionState[type === 'like' ? 'likes' : 'dislikes'] = Math.max(0, reactionState[type === 'like' ? 'likes' : 'dislikes'] - 1);
        reactionState.vote = null;
      } else {
        if (reactionState.vote === 'like') reactionState.likes = Math.max(0, reactionState.likes - 1);
        if (reactionState.vote === 'dislike') reactionState.dislikes = Math.max(0, reactionState.dislikes - 1);
        reactionState[type === 'like' ? 'likes' : 'dislikes'] += 1;
        reactionState.vote = type;
      }
      writeJson(storageKeyReactions, reactionState);
      renderReactions();
    };

    likeBtn.addEventListener('click', () => handleVote('like'));
    dislikeBtn.addEventListener('click', () => handleVote('dislike'));
    renderReactions();

    // Comments section
    const commentsWrap = document.createElement('div');
    commentsWrap.className = 'comments-section';
    commentsWrap.innerHTML = `
      <h2>Comments (<span data-comment-total>0</span>)</h2>
      <p class="comments-subtitle">Have a question about this topic or want to share feedback? Leave a comment below.</p>
      <form class="comment-form" novalidate>
        <div class="comment-field">
          <label for="comment-name">Your Name</label>
          <input type="text" id="comment-name" name="name" maxlength="60" placeholder="e.g., Ananya Sharma" required>
        </div>
        <div class="comment-field">
          <label for="comment-text">Comment</label>
          <textarea id="comment-text" name="comment" maxlength="1000" placeholder="Write your question or feedback here..." required></textarea>
        </div>
        <div class="comment-form-footer">
          <span class="comment-status" role="status" aria-live="polite"></span>
          <button type="submit" class="btn btn-primary btn-sm">Post Comment</button>
        </div>
      </form>
      <div class="comments-list"></div>
    `;

    const totalEl = commentsWrap.querySelector('[data-comment-total]');
    const form = commentsWrap.querySelector('.comment-form');
    const nameInput = commentsWrap.querySelector('#comment-name');
    const textInput = commentsWrap.querySelector('#comment-text');
    const statusEl = commentsWrap.querySelector('.comment-status');
    const listEl = commentsWrap.querySelector('.comments-list');

    const renderComments = () => {
      totalEl.textContent = String(comments.length);
      listEl.innerHTML = '';

      if (comments.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'comments-empty';
        empty.textContent = 'No comments yet. Be the first to share your thoughts or ask a question!';
        listEl.appendChild(empty);
        return;
      }

      comments.slice().reverse().forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'comment-item';

        const avatar = document.createElement('div');
        avatar.className = 'comment-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = (entry.name || '?').trim().charAt(0).toUpperCase();

        const body = document.createElement('div');
        body.className = 'comment-body';

        const meta = document.createElement('div');
        meta.className = 'comment-meta';

        const authorGroup = document.createElement('div');
        const author = document.createElement('span');
        author.className = 'comment-author';
        author.textContent = entry.name;
        const date = document.createElement('span');
        date.className = 'comment-date';
        date.textContent = ` · ${entry.date}`;
        authorGroup.appendChild(author);
        authorGroup.appendChild(date);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'comment-delete';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', () => {
          comments = comments.filter((c) => c.id !== entry.id);
          writeJson(storageKeyComments, comments);
          renderComments();
        });

        meta.appendChild(authorGroup);
        meta.appendChild(delBtn);

        const text = document.createElement('p');
        text.className = 'comment-text';
        text.textContent = entry.text;

        body.appendChild(meta);
        body.appendChild(text);
        item.appendChild(avatar);
        item.appendChild(body);
        listEl.appendChild(item);
      });
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const text = textInput.value.trim();

      if (!name || !text) {
        statusEl.textContent = 'Please enter both your name and comment.';
        return;
      }

      const now = new Date();
      const dateStr = now.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

      comments.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        text,
        date: dateStr,
      });

      writeJson(storageKeyComments, comments);
      nameInput.value = '';
      textInput.value = '';
      statusEl.textContent = 'Comment posted!';
      renderComments();

      setTimeout(() => {
        statusEl.textContent = '';
      }, 3000);
    });

    renderComments();
    feedback.appendChild(reactionsBar);
    feedback.appendChild(commentsWrap);
    articleCard.appendChild(feedback);
  }
});
