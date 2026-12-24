/*
 * Portfolio-Website — Shared JavaScript
 * Theme toggle, mobile nav, contact form, project filtering
 */
(function () {
  'use strict';

  const themeToggle = document.querySelector('.theme-toggle');
  const htmlEl = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The theme itself is set by a small script in each page's <head>, before first paint.
  // CSS shows the matching icon; the label is kept in step here.
  function updateThemeLabel() {
    const isLight = htmlEl.getAttribute('data-theme') === 'light';
    themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  }

  if (themeToggle) {
    updateThemeLabel();
    themeToggle.addEventListener('click', () => {
      const next = htmlEl.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      htmlEl.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: keep it for this page only */ }
      updateThemeLabel();
    });
  }

  const hamburger = document.querySelector('.nav__hamburger');
  const navList = document.querySelector('.nav__list');

  if (hamburger && navList) {
    const isMenuOpen = () => hamburger.getAttribute('aria-expanded') === 'true';
    const setMenu = (open) => {
      hamburger.setAttribute('aria-expanded', String(open));
      navList.classList.toggle('nav__list--open', open);
    };
    hamburger.addEventListener('click', () => {
      const open = !isMenuOpen();
      setMenu(open);
      if (open) navList.querySelector('.nav__link').focus();
    });
    document.querySelectorAll('.nav__link').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isMenuOpen()) {
        setMenu(false);
        hamburger.focus();
      }
    });
    // Tabbing past the header closes the menu, so focus never lands behind it
    document.addEventListener('focusin', (e) => {
      if (isMenuOpen() && !e.target.closest('header')) setMenu(false);
    });
  }

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav__link[href^="#"]');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  if (filterBtns.length > 0 && projectCards.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');
        filterBtns.forEach((b) => {
          b.classList.toggle('filter-btn--active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        projectCards.forEach((card) => {
          const category = card.getAttribute('data-category');
          const show = filter === 'all' || category === filter;
          card.style.opacity = '0';
          if (!reduceMotion.matches) card.style.transform = 'scale(0.95)';
          card.style.transition = reduceMotion.matches ? 'opacity 0.2s ease' : 'opacity 0.2s ease, transform 0.2s ease';
          setTimeout(() => {
            if (show) {
              card.style.display = '';
              void card.offsetWidth;
              card.style.opacity = '1';
              card.style.transform = 'scale(1)';
            } else {
              card.style.display = 'none';
            }
          }, 200);
        });
      });
    });
  }

  const contactForm = document.getElementById('contact-form');
  const formMessage = document.getElementById('form-message');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!contactForm.reportValidity()) return;
      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const message = contactForm.message.value.trim();
      const endpoint = (contactForm.dataset.endpoint || '').trim();
      const toAddress = contactForm.dataset.email;

      // Option 1: a form service (e.g. Formspree) delivers straight to the inbox
      if (endpoint) {
        const submitBtn = contactForm.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        fetch(endpoint, {
          method: 'POST',
          body: new FormData(contactForm),
          headers: { Accept: 'application/json' },
        })
          .then((response) => {
            if (!response.ok) throw new Error('Form submission failed');
            showFormMessage('Thanks! Your message has been sent.', 'success');
            contactForm.reset();
          })
          .catch(() => {
            showFormMessage(`Sorry, that didn't go through. Please email me at ${toAddress}.`, 'error');
          })
          .finally(() => { submitBtn.disabled = false; });
        return;
      }

      // Option 2 (default): open the visitor's email app with the message filled in
      const subject = `Portfolio message from ${name}`;
      const body = `${message}\n\n— ${name}\n${email}`;
      window.location.href = `mailto:${toAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showFormMessage(`Your email app should open with the message ready — just press send. If nothing opens, email me at ${toAddress}.`, 'success');
    });
  }

  function showFormMessage(text, type) {
    if (!formMessage) return;
    formMessage.textContent = text;
    formMessage.className = `form-message form-message--${type}`;
    formMessage.style.display = 'block';
    formMessage.setAttribute('role', type === 'error' ? 'alert' : 'status');
  }

  const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);
  document.querySelectorAll('.project-card, .section__header, .skill__category, .contact-item').forEach((el) => {
    observer.observe(el);
  });

  function highlightNav() {
    if (sections.length === 0 || navLinks.length === 0) return;
    const scrollY = window.pageYOffset;
    let current = null;
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 120;
      const sectionBottom = sectionTop + section.offsetHeight;
      if (scrollY >= sectionTop && scrollY < sectionBottom) {
        current = section.getAttribute('id');
      }
    });
    navLinks.forEach((link) => {
      link.classList.remove('nav__link--active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('nav__link--active');
      }
    });
  }

  if (sections.length > 0) {
    window.addEventListener('scroll', highlightNav);
    highlightNav();
  }

  /* Resume viewer: opens a modal; without JS the trigger links open the PDF directly */
  const resumeDialog = document.getElementById('resumeDialog');
  if (resumeDialog && typeof resumeDialog.showModal === 'function') {
    let lastTrigger = null;
    document.querySelectorAll('[data-resume-open]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        lastTrigger = trigger;
        resumeDialog.showModal();
        document.body.classList.add('modal-open');
      });
    });
    resumeDialog.querySelectorAll('[data-resume-close]').forEach((btn) => {
      btn.addEventListener('click', () => resumeDialog.close());
    });
    // Click on the backdrop (outside the panel) closes the dialog
    resumeDialog.addEventListener('click', (e) => {
      if (e.target === resumeDialog) resumeDialog.close();
    });
    resumeDialog.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      if (lastTrigger) lastTrigger.focus();
    });
  }

  /* Click-to-play game embeds: load the game only when the visitor asks for it */
  document.querySelectorAll('[data-game-launch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const frame = btn.closest('.game-frame');
      const iframe = document.createElement('iframe');
      iframe.src = frame.dataset.gameSrc;
      iframe.title = 'BlockBreak game';
      iframe.setAttribute('allow', 'autoplay; fullscreen');
      frame.classList.add('is-playing');
      frame.replaceChildren(iframe);
      frame.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'end' });
      iframe.addEventListener('load', () => iframe.focus());
    });
  });
})();
