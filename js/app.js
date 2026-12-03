/**
 * FESTA DI NATALE INFORMATICA & PROF BRAWL
 * Router a doppio portale "cugino", Archivio Figurine JSON e Lightbox 3D
 */

document.addEventListener('DOMContentLoaded', () => {
  // === RIFERIMENTI DOM ===
  const portals = {
    festa: document.getElementById('portal-festa'),
    brawl: document.getElementById('portal-brawl'),
  };

  const navLinks = document.querySelectorAll('.nav-link');
  const routeLinks = document.querySelectorAll('[data-route]');
  const pageSections = document.querySelectorAll('.page-section');

  // Menu mobile indipendenti per i due portali
  const mobileMenus = [
    {
      toggle: document.getElementById('festa-mobile-menu-toggle'),
      nav: document.getElementById('festa-nav'),
    },
    {
      toggle: document.getElementById('brawl-mobile-menu-toggle'),
      nav: document.getElementById('brawl-nav'),
    },
  ];

  // Sezione Figurine
  const yearSelect = document.getElementById('year-select');
  const figurineGrid = document.getElementById('figurine-grid');
  const figurineStatus = document.getElementById('figurine-status');
  const cardsCounter = document.getElementById('cards-counter');

  // Modale Lightbox
  const modal = document.getElementById('card-modal');
  const modalFlipper = document.getElementById('modal-card-flipper');
  const modalImgFront = document.getElementById('modal-img-front');
  const modalImgBack = document.getElementById('modal-img-back');
  const modalCardMeta = document.getElementById('modal-card-meta');
  const modalCardTitle = document.getElementById('modal-card-title');
  const modalFlipBtn = document.getElementById('modal-flip-btn');
  const modalPrevBtn = document.getElementById('modal-prev-btn');
  const modalNextBtn = document.getElementById('modal-next-btn');

  // === STATO APPLICAZIONE ===
  const PORTAL_ROUTES = {
    festa: ['festa-home', 'musica', 'buffet', 'attivita'],
    brawl: ['home', 'figurine', 'come-giocare', 'torneo', 'come-comprare'],
  };

  const DEFAULT_ROUTE = {
    festa: 'festa-home',
    brawl: 'home',
  };

  let allCards = [];
  let currentYearCards = [];
  let activeModalIndex = 0;

  // =========================================================================
  // 1. ROUTER SPA A DUE PORTALI ("CUGINI")
  // =========================================================================
  function resolvePortalAndRoute(rawRoute, explicitPortal) {
    if (explicitPortal && PORTAL_ROUTES[explicitPortal]) {
      const route = PORTAL_ROUTES[explicitPortal].includes(rawRoute)
        ? rawRoute
        : DEFAULT_ROUTE[explicitPortal];
      return { portal: explicitPortal, route };
    }

    if (PORTAL_ROUTES.brawl.includes(rawRoute)) {
      return { portal: 'brawl', route: rawRoute };
    }

    if (PORTAL_ROUTES.festa.includes(rawRoute)) {
      return { portal: 'festa', route: rawRoute };
    }

    return { portal: 'festa', route: DEFAULT_ROUTE.festa };
  }

  function navigateTo(rawRoute, explicitPortal = null) {
    const { portal: targetPortal, route: targetRoute } = resolvePortalAndRoute(
      rawRoute,
      explicitPortal
    );

    // Attiva solo il portale selezionato
    document.body.dataset.activePortal = targetPortal;
    Object.entries(portals).forEach(([portalName, portalEl]) => {
      if (!portalEl) return;
      const isActivePortal = portalName === targetPortal;
      portalEl.hidden = !isActivePortal;
      portalEl.classList.toggle('active', isActivePortal);
    });

    // Mostra solo la sezione attiva dentro il portale corrente
    pageSections.forEach((section) => {
      const parentPortal = section.closest('[data-portal]')?.dataset.portal;
      const isMatch = parentPortal === targetPortal && section.id === `page-${targetRoute}`;
      section.hidden = !isMatch;
      section.classList.toggle('active', isMatch);
    });

    // Aggiorna stato attivo nei link di navigazione
    navLinks.forEach((link) => {
      const linkPortal = link.dataset.portalTarget || link.closest('[data-portal]')?.dataset.portal;
      const isActive = linkPortal === targetPortal && link.dataset.route === targetRoute;
      link.classList.toggle('active', isActive);
    });

    // Chiudi eventuali menu mobile aperti
    closeAllMobileMenus();

    // Torna in cima alla pagina
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeAllMobileMenus() {
    mobileMenus.forEach(({ toggle, nav }) => {
      if (nav) nav.classList.remove('is-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function handleHashChange() {
    const hashRoute = window.location.hash.replace('#', '');
    navigateTo(hashRoute || DEFAULT_ROUTE.festa);
  }

  // Intercetta i click sui link con attributo data-route
  routeLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const route = link.dataset.route;
      const portalTarget = link.dataset.portalTarget || null;

      if (window.location.hash !== `#${route}`) {
        window.location.hash = route;
      } else {
        navigateTo(route, portalTarget);
      }
    });
  });

  // Toggle menu mobile per ciascun portale
  mobileMenus.forEach(({ toggle, nav }) => {
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  });

  window.addEventListener('hashchange', handleHashChange);
  handleHashChange();

  // =========================================================================
  // 2. CARICAMENTO DATI FIGURINE DA JSON
  // =========================================================================
  async function loadFigurineData() {
    if (!figurineGrid || !yearSelect || !cardsCounter) return;
    showStatus('Caricamento archivio figurine in corso...');

    try {
      const response = await fetch('data/figurine.json');
      if (!response.ok) {
        throw new Error(`Errore HTTP: ${response.status}`);
      }

      const data = await response.json();
      allCards = Array.isArray(data.figurine) ? data.figurine : [];

      if (allCards.length === 0) {
        showStatus('Nessuna figurina trovata nel file data/figurine.json.');
        return;
      }

      hideStatus();
      populateYearSelector();
    } catch (error) {
      console.error('Errore nel caricamento delle figurine:', error);
      showStatus(
        'Impossibile caricare il file data/figurine.json. Assicurati di aprire il sito tramite un server locale (es. Live Server) o su un hosting web.'
      );
    }
  }

  function showStatus(message) {
    if (!figurineStatus) return;
    figurineStatus.textContent = message;
    figurineStatus.hidden = false;
  }

  function hideStatus() {
    if (!figurineStatus) return;
    figurineStatus.hidden = true;
  }

  // =========================================================================
  // 3. SELETTORE ANNO & RENDER GRIGLIA 25 FIGURINE
  // =========================================================================
  function populateYearSelector() {
    const years = [...new Set(allCards.map((card) => card.anno))].sort((a, b) => b - a);

    yearSelect.innerHTML = '';
    years.forEach((year) => {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = `Edizione ${year}`;
      yearSelect.appendChild(option);
    });

    if (years.length > 0) {
      renderCardsByYear(years[0]);
    }
  }

  if (yearSelect) {
    yearSelect.addEventListener('change', (e) => {
      renderCardsByYear(Number(e.target.value));
    });
  }

  function renderCardsByYear(year) {
    currentYearCards = allCards
      .filter((card) => Number(card.anno) === Number(year))
      .sort((a, b) => a.numero - b.numero);

    cardsCounter.textContent = `${currentYearCards.length} figurine`;
    figurineGrid.innerHTML = '';

    currentYearCards.forEach((card, index) => {
      const cardEl = document.createElement('article');
      cardEl.className = 'figurina-item';
      cardEl.setAttribute('tabindex', '0');
      cardEl.setAttribute('role', 'button');
      cardEl.setAttribute('aria-label', `Apri figurina #${card.numero} - ${card.nome}`);

      cardEl.innerHTML = `
        <div class="card-3d-wrapper">
          <div class="card-3d-inner">
            <div class="card-face card-face--front">
              <img src="${card.fronte}" alt="${card.nome} - Fronte" loading="lazy" />
            </div>
            <div class="card-face card-face--back">
              <img src="${card.retro}" alt="${card.nome} - Retro" loading="lazy" />
            </div>
          </div>
        </div>
        <div class="figurina-caption">
          <span class="figurina-num">#${String(card.numero).padStart(2, '0')}</span>
          <span class="figurina-name">${card.nome}</span>
        </div>
      `;

      cardEl.addEventListener('click', () => openModal(index));
      cardEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(index);
        }
      });

      figurineGrid.appendChild(cardEl);
    });
  }

  // =========================================================================
  // 4. MODALE / LIGHTBOX A SCHERMO INTERO
  // =========================================================================
  function openModal(index) {
    if (!modal) return;
    activeModalIndex = index;
    updateModalContent();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    modalFlipper.classList.remove('is-flipped');
  }

  function updateModalContent() {
    const card = currentYearCards[activeModalIndex];
    if (!card) return;

    modalFlipper.classList.remove('is-flipped');

    modalImgFront.src = card.fronte;
    modalImgFront.alt = `${card.nome} - Fronte`;
    modalImgBack.src = card.retro;
    modalImgBack.alt = `${card.nome} - Retro`;

    modalCardMeta.textContent = `Anno ${card.anno} • Figurina #${String(card.numero).padStart(2, '0')} di ${currentYearCards.length}`;
    modalCardTitle.textContent = card.nome;
  }

  function toggleModalFlip() {
    modalFlipper.classList.toggle('is-flipped');
  }

  function showPrevCard() {
    if (currentYearCards.length === 0) return;
    activeModalIndex = (activeModalIndex - 1 + currentYearCards.length) % currentYearCards.length;
    updateModalContent();
  }

  function showNextCard() {
    if (currentYearCards.length === 0) return;
    activeModalIndex = (activeModalIndex + 1) % currentYearCards.length;
    updateModalContent();
  }

  if (modal) {
    modalFlipBtn.addEventListener('click', toggleModalFlip);
    modalFlipper.addEventListener('click', toggleModalFlip);
    modalPrevBtn.addEventListener('click', showPrevCard);
    modalNextBtn.addEventListener('click', showNextCard);

    modal.addEventListener('click', (e) => {
      if (e.target.dataset.closeModal === 'true') {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!modal || modal.hidden) return;

    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') showPrevCard();
    if (e.key === 'ArrowRight') showNextCard();
    if (e.key === ' ') {
      e.preventDefault();
      toggleModalFlip();
    }
  });

  // Avvio iniziale caricamento dati
  loadFigurineData();
});