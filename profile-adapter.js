(() => {
  const params = new URLSearchParams(location.search);
  const username = (params.get('username') || window.gitskinsProfile?.username || 'octocat').replace(/^@/, '').trim();
  const isPublished = params.has('publishedSlug');
  const githubUrl = `https://github.com/${encodeURIComponent(username)}`;
  let profile = null;
  let applying = false;

  const personalizationStyle = document.createElement('style');
  personalizationStyle.textContent = `
    img.gs-own-photo { object-fit: contain !important; object-position: center bottom !important; }
    #intro h1, section[id^="project-"] h2 { max-width:100%; overflow-wrap:anywhere; }
    #intro h1 { font-size:clamp(38px,7vw,96px); line-height:1.08; letter-spacing:-.04em; text-transform:none; white-space:normal; width:auto; }
    #intro h2 { font-size:clamp(20px,3vw,36px); max-width:30ch; white-space:normal; line-height:1.3; }
    section[id^="project-"] p { max-width:55ch; overflow-wrap:anywhere; }
    .gs-profile-error { position:fixed; inset:0; z-index:20000; display:grid; place-content:center; padding:32px; background:#101010; color:#fff; font:18px/1.6 sans-serif; }
    .gs-profile-error button { padding:12px 20px; cursor:pointer; }
    .gs-profile-signal { display:flex; flex-wrap:wrap; gap:12px 20px; margin:18px 0 0; color:#aaa; font:12px/1.4 Gotham, sans-serif; }
    .gs-profile-signal strong { color:#fff; font-weight:500; }
    body.gs-profile-failed > :not(.gs-profile-error) { visibility:hidden !important; }
    @media (max-width: 760px) {
      #intro h2 {
        display: block;
        width: min(15rem, calc(100vw - 8rem));
        max-width: min(15rem, calc(100vw - 8rem));
        font-size: clamp(1.45rem, 7vw, 2.25rem);
        line-height: 1.02;
        white-space: normal;
        word-break: normal;
        overflow-wrap: normal;
      }
      #intro h2 > * { min-width: 0; max-width: 100%; flex-shrink: 1; }
    }
  `;
  document.head.appendChild(personalizationStyle);

  const reposFor = (value) => {
    const seen = new Set();
    // Saved selections are intentional; only supplement unsaved public profiles.
    const candidates = Array.isArray(value.gitskins?.content?.projects)
      ? value.gitskins.content.projects.map((project) => ({ ...project, name: project.repoName, description: project.summary }))
      : [...(value.pinnedRepos || []), ...(value.featuredRepos || [])];
    return candidates.filter((repo) => {
      const key = String(repo.name || '').toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0, 3);
  };
  const setText = (node, value) => {
    if (node && value != null && node.textContent !== String(value)) node.textContent = value;
  };
  const safeUrl = (value) => {
    try { const url = new URL(value); return /^https?:$/.test(url.protocol) ? url.href : githubUrl; }
    catch { return githubUrl; }
  };
  const setLink = (anchor, href) => {
    if (!anchor) return;
    anchor.href = safeUrl(href);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  };

  function revealFallback() {
    if (isPublished) {
      // Published pages need a deterministic ready signal for the host shell
      // and a stable hero hook for visual/health checks. The source app's
      // entrance observer is intentionally decorative and may be deferred in
      // an embedded or background tab.
      document.body.classList.add('gitskins-published-ready');
      document.querySelector('#intro')?.classList.add('gitskins-published-hero');
    }
    document.querySelectorAll('[data-visible="false"]').forEach((node) => {
      node.setAttribute('data-visible', 'true');
      if (!node.matches('[class*="loader"], [class*="progress"]')) {
        node.style.setProperty('opacity', '1', 'important');
        node.style.setProperty('visibility', 'visible', 'important');
        node.style.setProperty('transform', 'none', 'important');
      }
    });
    document.querySelectorAll('[data-status="exited"]').forEach((node) => {
      node.setAttribute('data-status', 'entered');
    });
    document.querySelectorAll('[data-collapsed="true"]').forEach((node) => {
      node.setAttribute('data-collapsed', 'false');
    });
  }

  function apply() {
    if (!profile || applying) return;
    applying = true;
    const name = profile.name || username;
    const bio = profile.gitskins?.content?.longBio || profile.bio || `Explore projects by ${name}.`;
    const languages = (profile.languages || []).slice(0, 5).map((item) => item.name);
    const editorial = profile.gitskins?.content || {};
    const selfDescription = (profile.bio || '').split(/[|\n]/)[0].trim();
    const role = editorial.role || (selfDescription.length <= 80 ? selfDescription : '') || 'Selected work';
    const repos = reposFor(profile);

    document.title = `${name} | ${role}`;
    document.querySelectorAll('meta[name="author"], meta[property="og:site_name"]')
      .forEach((meta) => meta.content = name);
    document.querySelectorAll('meta[name="description"], meta[property="og:description"], meta[property="twitter:description"]')
      .forEach((meta) => meta.content = bio);
    document.querySelectorAll('meta[property="og:title"], meta[property="twitter:title"]')
      .forEach((meta) => meta.content = document.title);
    document.querySelectorAll('meta[property="og:image"], meta[property="twitter:image"]')
      .forEach((meta) => meta.content = profile.avatarUrl || '');
    document.querySelectorAll('meta[property="og:url"], meta[property="twitter:site"]')
      .forEach((meta) => meta.content = githubUrl);
    document.querySelectorAll('link[rel="canonical"]')
      .forEach((link) => link.href = githubUrl);

    const logo = document.querySelector('header a[aria-label]');
    if (logo) logo.setAttribute('aria-label', `${name}, ${role}`);
    const introName = document.querySelector('#intro h1');
    setText(introName, name);
    introName?.style.setProperty('opacity', '1', 'important');
    introName?.style.setProperty('visibility', 'visible', 'important');
    const introRole = document.querySelector('#intro h2');
    setText(introRole, editorial.headline || role);

    document.querySelectorAll('section[id^="project-"]').forEach((section, index) => {
      const repo = repos[index];
      section.hidden = !repo;
      section.setAttribute('aria-hidden', repo ? 'false' : 'true');
      if (repo) section.style.removeProperty('display');
      else section.style.setProperty('display', 'none', 'important');
      if (!repo) return;
      const editorialProject = Array.isArray(editorial.projects)
        ? editorial.projects.find((project) => project.repoName?.toLowerCase() === repo.name?.toLowerCase())
        : null;
      setText(section.querySelector('h2'), editorialProject?.title || repo.name.replaceAll('-', ' '));
      setText(section.querySelector('p'), repo.description || 'Explore the source code and documentation.');
      const action = section.querySelector('a[class*="button"]');
      setLink(action, repo.url);
      setText(action?.querySelector('span'), 'View repository');
    });

    const details = document.querySelector('#details');
    if (details) {
      setText(details.querySelector('h3 [data-hidden="true"]'), `About ${name}`);
      setText(details.querySelector('h3 [aria-hidden="true"]'), `About ${name}`);
      const paragraphs = details.querySelectorAll('p');
      setText(paragraphs[0], bio);
      setText(paragraphs[1], [profile.location ? `Based in ${profile.location}.` : '', languages.length ? `Languages used in public projects: ${languages.join(', ')}.` : 'More work is available on GitHub.'].filter(Boolean).join(' '));
      const signal = details.querySelector('.gs-profile-signal') || document.createElement('p');
      signal.className = 'gs-profile-signal';
      signal.innerHTML = [
        `<span><strong>${Number(profile.totalRepos ?? profile.repositoryCount ?? 0).toLocaleString()}</strong> repositories</span>`,
        `<span><strong>${Number(profile.totalStars ?? 0).toLocaleString()}</strong> stars</span>`,
        `<span><strong>${Number(profile.followers ?? 0).toLocaleString()}</strong> followers</span>`,
      ].join('');
      if (!signal.parentElement) details.querySelector('._column_s38cy_50')?.appendChild(signal);
      const contact = details.querySelector('a[class*="button"]');
      const destination = safeUrl(profile.websiteUrl);
      setLink(contact, destination);
      setText(contact?.querySelector('span'), destination === githubUrl ? 'Connect on GitHub' : 'Visit my website');
      const image = details.querySelector('img:not([aria-hidden="true"])');
      // The owner's own cut-out (added in the builder) replaces the GitHub
      // avatar; it is only ever a URL on our media origin (the profile API
      // sanitises it), so it can be assigned directly.
      const ownPhoto = typeof profile.gitskins?.content?.photoUrl === 'string' ? profile.gitskins.content.photoUrl : '';
      if (image && (ownPhoto || profile.avatarUrl)) {
        image.src = ownPhoto || profile.avatarUrl;
        image.srcset = '';
        image.alt = `${name} profile photo`;
        image.classList.toggle('gs-own-photo', Boolean(ownPhoto));
      }
    }

    document.querySelectorAll('header nav a').forEach((anchor) => {
      const label = (anchor.textContent || '').trim().toLowerCase();
      if (label === 'articles') anchor.href = `${githubUrl}?tab=repositories`;
      if (label === 'contact') anchor.href = githubUrl;
      if (anchor.target === '_blank' || /hamish|figma|bsky/i.test(anchor.href)) setLink(anchor, githubUrl);
    });
    document.querySelectorAll('a[href]').forEach((anchor) => {
      if (/hamishw|qwilr|figma\.com|bsky\.app/i.test(anchor.href)) setLink(anchor, githubUrl);
    });
    const footer = document.querySelector('footer');
    if (footer) {
      setText(footer.querySelector('span span'), `© ${new Date().getFullYear()} ${name}.`);
      const footerLink = footer.querySelector('a');
      setLink(footerLink, githubUrl);
      setText(footerLink, `@${username} on GitHub`);
    }

    if (!document.querySelector('[data-gitskins-credit]')) {
      const credit = document.createElement('a');
      credit.dataset.gitskinsCredit = '';
      credit.href = 'https://github.com/HamishMW/portfolio';
      credit.target = '_blank';
      credit.rel = 'noopener noreferrer';
      credit.textContent = 'Original portfolio by Hamish Williams ↗';
      credit.style.cssText = 'position:fixed;z-index:10000;left:14px;bottom:14px;padding:8px 11px;border:1px solid #666;border-radius:999px;background:#111;color:#fff;font:600 11px/1.2 sans-serif;text-decoration:none';
      document.body.appendChild(credit);
    }
    document.body.classList.remove('gitskins-profile-pending');
    document.body.classList.remove('gs-profile-failed');
    // The source app's entrance animation relies on IntersectionObserver. Some
    // browsers defer that observer when this runtime is nested inside the
    // published-page iframe, leaving every section at opacity: 0. Once the
    // stored profile has been applied, published pages should always reveal
    // usable content even if the decorative entrance animation never starts.
    if (isPublished) revealFallback();

    applying = false;
  }

  // Pass the saved draft or published page explicitly, as the other runtimes
  // do, so its edits and photo load even when the referrer is stripped.
  function profileQuery() {
    const query = new URLSearchParams({ username });
    const page = new URLSearchParams(window.location.search);
    ['buildId', 'publishedSlug'].forEach((key) => { const value = page.get(key); if (value) query.set(key, value); });
    return query.toString();
  }

  function startPersonalization() {
    const profileRequest = window.gitskinsProfile
      ? Promise.resolve({ profile: window.gitskinsProfile })
      : fetch(`/api/portfolio-profile?${profileQuery()}`)
          .then((response) => response.ok ? response.json() : Promise.reject(new Error('Profile unavailable')));
    profileRequest
      .then((data) => {
        if (!data.profile || typeof data.profile !== 'object') throw new Error('Profile unavailable');
        profile = data.profile;
        apply();
        window.setTimeout(revealFallback, 4500);
        window.setTimeout(revealFallback, 9000);
      })
      .catch(() => {
        const error = document.createElement('section');
        error.className = 'gs-profile-error';
        error.setAttribute('role', 'alert');
        const message = document.createElement('p');
        message.textContent = 'This portfolio could not load. Please try again.';
        const retry = document.createElement('button');
        retry.textContent = 'Try again';
        retry.onclick = () => { error.remove(); startPersonalization(); };
        error.append(message, retry);
        document.body.appendChild(error);
        document.body.classList.add('gs-profile-failed');
        document.body.classList.remove('gitskins-profile-pending');
      });
  }

  function schedulePersonalization() {
    const start = () => window.setTimeout(startPersonalization, 0);
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(start, { timeout: 2500 });
    } else {
      start();
    }
  }

  // This adapter is loaded before the cloned Remix/React bundle. Mutating the
  // server-rendered markup before hydration causes React errors 418/423 and can
  // leave hosted portfolios as a black page. Wait for the source app to finish
  // loading before replacing its original owner data.
  if (document.readyState === 'complete') {
    schedulePersonalization();
  } else {
    window.addEventListener('load', schedulePersonalization, { once: true });
  }
})();
