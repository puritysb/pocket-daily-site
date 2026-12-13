// No analytics, storage, network requests or automatic media playback.
document.querySelectorAll('[data-print]').forEach(button => {
  button.addEventListener('click', () => window.print());
});
document.querySelectorAll('[data-lang-container]').forEach(container => {
  const buttons = container.querySelectorAll('[data-lang-target]');
  const panes = container.querySelectorAll('[data-lang-pane]');
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const target = button.getAttribute('data-lang-target');
      buttons.forEach(b => {
        const active = b.getAttribute('data-lang-target') === target;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      panes.forEach(pane => {
        pane.hidden = pane.getAttribute('data-lang-pane') !== target;
      });
    });
  });
});
document.querySelectorAll('[data-intro-player]').forEach(player => {
  const buttons = player.querySelectorAll('[data-video-lang]');
  const video = player.querySelector('video');
  const source = video ? video.querySelector('source') : null;
  const fallback = document.getElementById('intro-video-fallback');
  const download = document.getElementById('intro-video-download');
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const lang = button.getAttribute('data-video-lang');
      const src = button.getAttribute('data-video-src');
      const poster = button.getAttribute('data-video-poster');
      buttons.forEach(b => {
        const active = b === button;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (video && source && src) {
        const wasPlaying = !video.paused && !video.ended;
        const currentTime = video.currentTime || 0;
        video.setAttribute('poster', poster || '');
        source.setAttribute('src', src);
        if (fallback) fallback.setAttribute('href', src);
        if (download) download.setAttribute('href', src);
        video.load();
        Array.from(video.textTracks || []).forEach(track => {
          if (track.language === lang) track.mode = 'showing';
          else if (track.mode === 'showing') track.mode = 'disabled';
        });
        if (currentTime > 0) {
          video.addEventListener('loadedmetadata', () => {
            if (currentTime < video.duration) video.currentTime = currentTime;
            if (wasPlaying) video.play().catch(() => {});
          }, {once: true});
        } else if (wasPlaying) {
          video.play().catch(() => {});
        }
      }
      // Also synchronize the main intro transcript language tab below if present.
      const introTranscriptTab = document.querySelector('[data-lang-group="intro"] [data-lang-target="' + lang + '"]');
      if (introTranscriptTab) introTranscriptTab.click();
    });
  });
});

// The six feature films share the same edit. Keep the current scene when
// switching language. Without JavaScript the links open each MP4 directly.
document.querySelectorAll('.film[data-feature-film]').forEach(figure => {
  const video = figure.querySelector('video');
  const links = figure.querySelectorAll('[data-film-lang]');
  let position = 0;
  let resume = false;
  links.forEach(link => {
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.getAttribute('aria-current') === 'true') return;
      if (video.readyState >= 1) {
        position = video.ended ? 0 : video.currentTime;
        resume = !video.paused && !video.ended;
      }
      links.forEach(other => other.setAttribute('aria-current', String(other === link)));
      video.poster = link.dataset.poster;
      video.lang = link.dataset.filmLang;
      video.src = link.href;
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        if (position < video.duration) video.currentTime = position;
        if (resume) video.play().catch(() => { /* Native controls remain available. */ });
      };
    });
  });
});
