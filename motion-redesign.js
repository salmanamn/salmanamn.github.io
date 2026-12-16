(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const username = (params.get('username') || 'octocat').replace(/^@/, '').trim() || 'octocat';
  const githubUrl = `https://github.com/${encodeURIComponent(username)}`;
  const source = () => document.querySelector('#details');
  const text = (node, fallback = '') => (node?.textContent || fallback).replace(/\s+/g, ' ').trim();
  const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const formatNumber = (value) => number(value).toLocaleString();
  const safeUrl = (value) => {
    try {
      const url = new URL(value || githubUrl, window.location.href);
      return /^https?:$/.test(url.protocol) ? url.href : githubUrl;
    } catch {
      return githubUrl;
    }
  };
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  };
  const anchor = (label, href, className = '') => {
    const node = el('a', className, label);
    node.href = safeUrl(href);
    return node;
  };

  function getSourceRepos() {
    return [...document.querySelectorAll('section[id^="project-"]')].map((section) => ({
      name: text(section.querySelector('h2'), 'Repository'),
      description: text(section.querySelector('p'), 'Explore the source code and documentation.'),
      url: section.querySelector('a[href]')?.href || githubUrl,
    })).filter((repo) => repo.name);
  }

  function normalizeRepos(profile) {
    const editorial = profile?.gitskins?.content;
    const saved = Array.isArray(editorial?.projects) ? editorial.projects : [];
    const candidates = [
      ...saved.map((item) => ({ ...item, name: item.repoName || item.name, description: item.summary || item.description })),
      ...(Array.isArray(profile?.pinnedRepos) ? profile.pinnedRepos : []),
      ...(Array.isArray(profile?.featuredRepos) ? profile.featuredRepos : []),
      ...getSourceRepos(),
    ];
    const seen = new Set();
    return candidates.filter((repo) => {
      const key = String(repo.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  }

  async function loadProfile() {
    if (window.gitskinsProfile && typeof window.gitskinsProfile === 'object') return window.gitskinsProfile;
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`/api/portfolio-profile?username=${encodeURIComponent(username)}`, { signal: controller.signal });
      window.clearTimeout(timeout);
      if (!response.ok) return null;
      const payload = await response.json();
      return payload?.profile && typeof payload.profile === 'object' ? payload.profile : null;
    } catch {
      return null;
    }
  }

  function readFallbackProfile() {
    const detailsNode = source();
    const intro = document.querySelector('#intro');
    const signal = detailsNode?.querySelector('.gs-profile-signal');
    const statValues = [...(signal?.querySelectorAll('strong') || [])].map((node) => number(text(node)));
    const avatar = detailsNode?.querySelector('img:not([aria-hidden="true"])')?.currentSrc || detailsNode?.querySelector('img:not([aria-hidden="true"])')?.src || '';
    const languages = text(detailsNode?.querySelectorAll('p')[1]).match(/(?:CSS|HTML|JavaScript|TypeScript|Python|Ruby|Go|Rust|Java|C\+\+)/gi) || [];
    return {
      name: text(intro?.querySelector('h1'), username),
      bio: text(detailsNode?.querySelector('p'), `Explore projects by ${username}.`),
      avatarUrl: avatar,
      location: '',
      websiteUrl: githubUrl,
      totalRepos: statValues[0] || getSourceRepos().length,
      totalStars: statValues[1] || 0,
      followers: statValues[2] || 0,
      languages: languages.map((name) => ({ name })),
    };
  }

  function createMetric(value, label) {
    const item = el('div', 'gs-motion-metric');
    item.append(el('strong', '', formatNumber(value)), el('span', '', label));
    return item;
  }

  function createProject(repo, index) {
    const project = anchor('', repo.url || githubUrl, 'gs-motion-project');
    project.setAttribute('data-reveal', 'true');
    project.setAttribute('aria-label', `Open ${repo.name} repository`);
    const top = el('div', 'gs-motion-project-top');
    top.append(el('span', 'gs-motion-project-index', String(index + 1).padStart(2, '0')));
    const language = repo.language || (Array.isArray(repo.languages) ? repo.languages[0]?.name : '') || 'Open source';
    top.append(el('span', 'gs-motion-project-language', language));
    const title = el('h3', '', String(repo.name).replaceAll('-', ' '));
    const description = el('p', '', repo.description || 'Explore the source code and documentation.');
    const footer = el('div', 'gs-motion-project-footer', 'View repository');
    project.append(top, title, description, footer);
    project.dataset.stars = String(number(repo.stars ?? repo.stargazers_count));
    project.dataset.forks = String(number(repo.forks ?? repo.forks_count));
    return project;
  }

  function build(profile) {
    if (document.querySelector('#gs-motion-redesign')) return;
    const data = profile || readFallbackProfile();
    const editorial = data.gitskins?.content || {};
    const name = data.name || username;
    const bio = editorial.longBio || data.bio || `Explore projects by ${name}.`;
    const role = editorial.headline || editorial.role || text(document.querySelector('#intro h2'), 'Developer and builder');
    const repos = normalizeRepos(data);
    const languageNames = [...new Set([
      ...(Array.isArray(data.languages) ? data.languages.map((item) => typeof item === 'string' ? item : item?.name) : []),
      ...repos.map((repo) => repo.language),
    ].filter(Boolean))].slice(0, 8);
    const root = el('div', 'gs-motion-redesign');
    root.id = 'gs-motion-redesign';

    const displacement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    displacement.setAttribute('aria-hidden', 'true');
    displacement.setAttribute('class', 'gs-motion-filters');
    displacement.innerHTML = `<defs><filter id="gs-motion-displace" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.024" numOctaves="3" seed="7" result="noise"><animate attributeName="baseFrequency" dur="16s" values="0.012 0.024;0.018 0.012;0.01 0.02;0.012 0.024" repeatCount="indefinite" /></feTurbulence><feDisplacementMap in="SourceGraphic" in2="noise" scale="34" xChannelSelector="R" yChannelSelector="B" /></filter></defs>`;
    root.append(displacement);

    const progress = el('div', 'gs-motion-progress');
    progress.setAttribute('aria-hidden', 'true');
    progress.append(el('i'));
    root.append(progress);

    const nav = el('nav', 'gs-motion-nav');
    nav.setAttribute('aria-label', 'Portfolio sections');
    const brand = anchor('', '#gs-motion-hero', 'gs-motion-brand');
    brand.append(el('span', 'gs-motion-brand-mark', 'G'), el('span', '', name));
    const links = el('div', 'gs-motion-nav-links');
    [['Work', '#gs-motion-work'], ['About', '#gs-motion-about'], ['Contact', '#gs-motion-contact']].forEach(([label, href]) => {
      const link = anchor(label, href);
      link.dataset.nav = href.slice(1);
      links.append(link);
    });
    const motionToggle = el('button', 'gs-motion-motion-toggle', 'Motion');
    motionToggle.type = 'button';
    motionToggle.setAttribute('aria-pressed', 'true');
    motionToggle.setAttribute('aria-label', 'Toggle portfolio motion');
    nav.append(brand, links, motionToggle);
    root.append(nav);

    const hero = el('section', 'gs-motion-section gs-motion-hero');
    hero.id = 'gs-motion-hero';
    hero.setAttribute('aria-labelledby', 'gs-motion-title');
    const ambient = el('div', 'gs-motion-ambient');
    ambient.setAttribute('aria-hidden', 'true');
    if (data.avatarUrl) {
      const ambientImage = el('img');
      ambientImage.src = safeUrl(data.avatarUrl);
      ambientImage.alt = '';
      ambient.append(ambientImage);
    }
    ambient.append(el('span', 'gs-motion-ambient-orb'));
    hero.append(ambient);
    const heroCopy = el('div', 'gs-motion-hero-copy');
    heroCopy.append(el('p', 'gs-motion-eyebrow', name.toUpperCase()));
    const heroTitle = el('h1', '', '');
    heroTitle.id = 'gs-motion-title';
    const roleWordCandidate = String(role).split(/[+,/]/)[0].trim().split(/\s+/)[0] || 'Developer';
    const roleWord = /^(selected|profile|portfolio)$/i.test(roleWordCandidate) ? 'Developer' : roleWordCandidate;
    const stackWord = languageNames[0] || 'GitHub';
    heroTitle.append(el('span', '', roleWord), el('span', '', `+ ${stackWord}`));
    heroCopy.append(heroTitle);
    const heroDetails = el('div', 'gs-motion-hero-details');
    heroDetails.append(el('span', '', `Building at @${username}`));
    heroDetails.append(el('span', '', languageNames.slice(0, 4).join(' · ') || 'Public work · Open source'));
    heroCopy.append(heroDetails);
    const heroActions = el('div', 'gs-motion-hero-actions');
    heroActions.append(anchor('Explore the work', '#gs-motion-work', 'gs-motion-button primary'));
    heroActions.append(anchor('Open GitHub', githubUrl, 'gs-motion-button'));
    heroCopy.append(heroActions);
    const heroRule = el('div', 'gs-motion-hero-rule');
    heroRule.setAttribute('aria-hidden', 'true');
    const scrollCue = el('a', 'gs-motion-scroll-cue', 'Scroll');
    scrollCue.href = '#gs-motion-work';
    scrollCue.setAttribute('aria-label', 'Scroll to selected work');
    hero.append(heroCopy, heroRule, scrollCue);
    root.append(hero);

    const work = el('section', 'gs-motion-section', '');
    work.id = 'gs-motion-work';
    work.setAttribute('aria-labelledby', 'gs-motion-work-title');
    const workHeading = el('div', 'gs-motion-section-heading');
    const workTitle = el('h2', '', 'Selected work.');
    workTitle.id = 'gs-motion-work-title';
    workHeading.append(workTitle, el('p', '', 'A living selection of repositories, experiments, and shipped ideas. Follow the signal back to the source.'));
    work.append(workHeading);
    const grid = el('div', 'gs-motion-project-grid');
    (repos.length ? repos : getSourceRepos()).forEach((repo, index) => grid.append(createProject(repo, index)));
    work.append(grid);
    root.append(work);

    const about = el('section', 'gs-motion-section gs-motion-about');
    about.id = 'gs-motion-about';
    about.setAttribute('aria-labelledby', 'gs-motion-about-title');
    const aboutHeading = el('div', 'gs-motion-about-heading');
    const aboutKicker = el('p', 'gs-motion-kicker', 'The person behind the work');
    const aboutTitle = el('h2', '', 'Built in public.');
    aboutTitle.id = 'gs-motion-about-title';
    aboutHeading.append(aboutKicker, aboutTitle);
    const aboutCopy = el('div', 'gs-motion-about-copy');
    aboutCopy.append(el('p', '', bio));
    aboutCopy.append(el('p', '', data.location ? `Based in ${data.location}. The public work is the best way to understand how ${name} thinks, builds, and ships.` : `The public work is the best way to understand how ${name} thinks, builds, and ships.`));
    const chips = el('div', 'gs-motion-about-grid');
    languageNames.forEach((language) => chips.append(el('span', 'gs-motion-chip', language)));
    aboutCopy.append(chips);
    const aboutStats = el('div', 'gs-motion-about-stats');
    [['Repositories', data.totalRepos ?? data.repositoryCount ?? repos.length], ['Stars', data.totalStars], ['Followers', data.followers], ['Projects shown', repos.length]].forEach(([label, value]) => {
      const stat = el('div', 'gs-motion-about-stat');
      stat.append(el('strong', '', formatNumber(value)), el('span', '', label));
      aboutStats.append(stat);
    });
    aboutCopy.append(aboutStats);
    about.append(aboutHeading, aboutCopy);
    root.append(about);

    const contact = el('section', 'gs-motion-section gs-motion-contact');
    contact.id = 'gs-motion-contact';
    contact.setAttribute('aria-labelledby', 'gs-motion-contact-title');
    const contactCopy = el('div', 'gs-motion-contact-copy');
    const contactTitle = el('h2', '', 'Keep the signal moving.');
    contactTitle.id = 'gs-motion-contact-title';
    contactCopy.append(el('p', 'gs-motion-kicker', 'What is next'), contactTitle, el('p', '', `Explore more from ${name}, follow the next idea, or open a conversation on GitHub.`));
    const contactActions = el('div', 'gs-motion-contact-row');
    contactActions.append(anchor(`Visit @${username}`, githubUrl, 'gs-motion-button primary'));
    if (data.websiteUrl) contactActions.append(anchor('Personal site', data.websiteUrl, 'gs-motion-button'));
    contact.append(contactCopy, contactActions);
    root.append(contact);

    const footer = el('footer', 'gs-motion-footer');
    footer.append(el('span', '', `© ${new Date().getFullYear()} ${name}`), document.createTextNode(' · Built from public GitHub work'));
    root.append(footer);

    document.body.append(root);
    document.body.classList.remove('gitskins-profile-pending');
    document.body.classList.add('motion-redesign-ready');
    wireMotion(root, motionToggle);
  }

  function wireMotion(root, toggle) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let motionEnabled = !reduce && localStorage.getItem('gitskins-motion-enabled') !== 'false';
    const setMotion = (enabled) => {
      motionEnabled = enabled;
      document.body.classList.toggle('gs-motion-no-motion', !enabled);
      toggle.setAttribute('aria-pressed', String(enabled));
      try { localStorage.setItem('gitskins-motion-enabled', String(enabled)); } catch {}
    };
    setMotion(motionEnabled);
    toggle.addEventListener('click', () => setMotion(!motionEnabled));

    const progress = root.querySelector('.gs-motion-progress i');
    const updateProgress = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress.style.width = `${Math.min(100, Math.max(0, (window.scrollY / max) * 100))}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    const reveal = (entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('is-visible');
    });
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(reveal, { threshold: .18 }) : null;
    root.querySelectorAll('[data-reveal]').forEach((node) => observer ? observer.observe(node) : node.classList.add('is-visible'));

    const navItems = [...root.querySelectorAll('[data-nav]')];
    const sections = ['gs-motion-work', 'gs-motion-about', 'gs-motion-contact'].map((id) => document.getElementById(id)).filter(Boolean);
    const navObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) navItems.forEach((item) => item.setAttribute('aria-current', item.dataset.nav === entry.target.id ? 'true' : 'false'));
    }), { rootMargin: '-30% 0px -55% 0px', threshold: 0 }) : null;
    sections.forEach((section) => navObserver?.observe(section));

    const signal = root.querySelector('.gs-motion-signal');
    if (signal && !reduce) {
      signal.addEventListener('pointermove', (event) => {
        const rect = signal.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - .5) * 9;
        const y = ((event.clientY - rect.top) / rect.height - .5) * 9;
        signal.style.setProperty('--gs-pointer-x', `${x}px`);
        signal.style.setProperty('--gs-pointer-y', `${y}px`);
      });
      signal.addEventListener('pointerleave', () => {
        signal.style.setProperty('--gs-pointer-x', '0px');
        signal.style.setProperty('--gs-pointer-y', '0px');
      });
    }
  }

  async function start() {
    if (document.querySelector('#gs-motion-redesign')) return;
    const deadline = Date.now() + 7000;
    while (document.body.classList.contains('gitskins-profile-pending') && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 80));
    }
    const profile = await loadProfile();
    build(profile || readFallbackProfile());
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', () => window.setTimeout(start, 0), { once: true });
  else window.setTimeout(start, 0);
})();
