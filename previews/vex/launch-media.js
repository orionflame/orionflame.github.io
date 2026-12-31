/* Pragmatic VEX launch page: click-to-load YouTube players.
 * Images are plain <img> elements that load with the page; this script never
 * defers, strips or re-prioritizes them. Only the video iframe waits for a click. */
(() => {
  'use strict';

  const EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

  // Warm the connection for the player so the first click starts quickly.
  // This opens a connection only; no video data is requested before a click.
  if (!document.head.querySelector(`link[rel="preconnect"][href="${EMBED_ORIGIN}"]`)) {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = EMBED_ORIGIN;
    link.crossOrigin = '';
    document.head.append(link);
  }

  function installImageFallback(image, button) {
    const handleError = () => {
      const videoId = button.dataset.video;
      if (!videoId || image.dataset.fallbackTried === 'true') {
        image.hidden = true;
        button.setAttribute('aria-label', `Preview image unavailable. Play ${button.dataset.title}`);
        return;
      }
      image.dataset.fallbackTried = 'true';
      image.src = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
    };
    image.addEventListener('error', handleError);
    if (image.complete && image.getAttribute('src') && image.naturalWidth === 0) queueMicrotask(handleError);
  }

  function addPlayerChrome(button, slot) {
    const title = button.dataset.title || 'Video';
    if (!button.querySelector('.player-title')) {
      const label = document.createElement('span');
      label.className = 'player-title';
      label.textContent = title;
      button.append(label);
    }
    let direct = slot.querySelector(':scope > .player-link');
    if (!direct) {
      direct = document.createElement('a');
      direct.className = 'player-link';
      direct.textContent = 'YT';
      direct.style.fontSize = '11px';
      direct.style.fontWeight = '800';
      direct.href = `https://www.youtube.com/watch?v=${encodeURIComponent(button.dataset.video)}`;
      direct.target = '_blank';
      direct.rel = 'noopener noreferrer';
      direct.title = 'Open on YouTube';
      direct.setAttribute('aria-label', `Open on YouTube: ${title}`);
      slot.append(direct);
    }
    return { title, direct };
  }

  const START_VOLUME = 20;
  let activePlayer = null;
  let apiReady;

  // Load once on the first click. The embed still has native controls if the API is blocked.
  function loadPlayerAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!apiReady) {
      apiReady = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        window.onYouTubeIframeAPIReady = () => resolve(window.YT);
        script.onerror = () => {
          apiReady = null;
          script.remove();
          resolve(null);
        };
        document.head.append(script);
      });
    }
    return apiReady;
  }

  function closePlayer(player, restoreFocus = true) {
    if (!player) return;
    clearTimeout(player.loadTimer);
    player.api?.destroy();
    player.slot.replaceChildren(player.button, player.direct);
    delete player.slot.dataset.state;
    if (activePlayer === player) activePlayer = null;
    if (restoreFocus && player.button.isConnected) player.button.focus();
  }

  document.querySelectorAll('button.video-cover[data-video]').forEach((button) => {
    const slot = button.closest('.media-slot');
    const image = button.querySelector('img');
    if (!slot || !image) return;

    const { title, direct } = addPlayerChrome(button, slot);
    installImageFallback(image, button);

    button.addEventListener('click', () => {
      if (slot.dataset.state) return;
      if (activePlayer && activePlayer.slot !== slot) closePlayer(activePlayer, false);
      slot.dataset.state = 'loading';

      // Keep notices in the player. A sibling here would occupy the next grid cell.
      const status = document.createElement('span');
      status.className = 'player-title';
      status.setAttribute('role', 'status');
      status.style.right = '88px'; // Leave room for the close and YouTube controls.
      status.hidden = true;

      const restore = document.createElement('button');
      restore.type = 'button';
      restore.textContent = '×';
      restore.className = 'player-reset';
      restore.setAttribute('aria-label', `Close video: ${title}`);
      restore.title = 'Close video';

      const frame = document.createElement('iframe');
      frame.title = title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      const params = new URLSearchParams({
        autoplay: '0', rel: '0', playsinline: '1', enablejsapi: '1',
        origin: location.origin, widget_referrer: location.href,
      });
      frame.src = `${EMBED_ORIGIN}/embed/${encodeURIComponent(button.dataset.video)}?${params}`;

      const player = { button, direct, frame, loadTimer: 0, slot, api: null };
      activePlayer = player;

      restore.addEventListener('click', () => closePlayer(player));
      frame.addEventListener('load', () => {
        if (activePlayer !== player) return;
        clearTimeout(player.loadTimer);
        slot.dataset.state = 'ready';
        status.hidden = true;
        status.textContent = '';
      }, { once: true });
      function showFallback(message) {
        if (activePlayer !== player) return;
        clearTimeout(player.loadTimer);
        slot.dataset.state = 'error';
        status.hidden = false;
        status.textContent = message;
      }
      frame.addEventListener('error', () => {
        showFallback('Video unavailable. Use the YouTube link.');
      }, { once: true });
      player.loadTimer = window.setTimeout(() => {
        if (slot.dataset.state === 'loading') {
          showFallback('Still loading. You can open this video on YouTube.');
        }
      }, 12000);

      slot.replaceChildren(frame, direct, restore, status);
      loadPlayerAPI().then((YT) => {
        if (!YT || activePlayer !== player) return;
        player.api = new YT.Player(frame, {
          host: EMBED_ORIGIN,
          events: {
            onReady({ target }) {
              if (activePlayer !== player) return;
              // Set once, before playback. Leave subsequent slider changes alone.
              target.setVolume(START_VOLUME);
              if (!document.hidden) target.playVideo();
            },
          },
        });
      });
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activePlayer) closePlayer(activePlayer);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !activePlayer?.frame?.contentWindow) return;
    try {
      activePlayer.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), EMBED_ORIGIN);
    } catch (_) {
      // Ignore a player removed while the tab was being hidden.
    }
  });
  // Warm image decode in the background after load (no overlay, no scroll hooks)
  // so offscreen thumbnails are already decoded before the user scrolls down.
  const warmDecode = () => {
    for (const img of document.images) {
      if (img.complete && img.naturalWidth > 0 && typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    }
  };
  if (document.readyState === 'complete') warmDecode();
  else window.addEventListener('load', warmDecode, { once: true });
})();
