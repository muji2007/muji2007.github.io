(() => {
  const MODE_STORAGE_KEY = 'sidebar-music-mode';
  const desktop = window.matchMedia('(min-width: 769px)');

  const getPlayerCard = () => document.querySelector('.music-floating-player');
  const getPlayer = () => document.querySelector('.music-floating-player .aplayer');
  const getList = () => document.querySelector('.music-floating-player .aplayer-list');

  const getNativeButton = selector => document.querySelector(`.music-floating-player ${selector}`);

  const moveSidebarPlayer = () => {
    const playerCard = getPlayerCard();
    const stickyLayout = document.querySelector('.home-sidebar-container .sticky-container, #aside-content .sticky_layout');

    const profile = stickyLayout?.querySelector('.sidebar-content');
    const links = stickyLayout?.querySelector('.sidebar-links');
    if (profile && links) {
      for (const link of links.querySelectorAll('a.links')) {
        link.classList.add('profile-follow-link');
        profile.appendChild(link);
      }
      links.querySelector('.site-name')?.remove();
      if (!links.querySelector('.announcement')?.textContent.trim()) links.remove();
    }

    if (!playerCard) return;

    const inSidebar = Boolean(stickyLayout && desktop.matches);
    const launcher = getLauncher();
    launcher.hidden = inSidebar;
    playerCard.classList.toggle('is-floating', !inSidebar);

    if (inSidebar) {
      if (!stickyLayout.contains(playerCard)) {
        const profile = stickyLayout.querySelector('.sidebar-content');
        if (profile) profile.insertAdjacentElement('afterend', playerCard);
        else stickyLayout.prepend(playerCard);
      }
      playerCard.classList.remove('is-open');
      launcher.setAttribute('aria-expanded', 'false');
    } else if (playerCard.parentElement !== document.body) {
      document.body.appendChild(playerCard);
    }

    playerCard.classList.add('is-mounted');
  };

  const getLauncher = () => {
    let launcher = document.querySelector('.music-player-launcher');
    if (launcher) return launcher;

    const card = getPlayerCard();
    card.id = 'blog-music-player';
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'music-player-launcher';
    launcher.innerHTML = '<i class="fas fa-compact-disc" aria-hidden="true"></i><span>Music</span>';
    launcher.setAttribute('aria-controls', card.id);
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', '展开或收起音乐播放器');
    launcher.addEventListener('click', () => {
      const open = card.classList.toggle('is-open');
      launcher.setAttribute('aria-expanded', String(open));
    });
    document.body.appendChild(launcher);
    return launcher;
  };

  const readPlayerSettings = () => {
    const storageKeys = ['metingjs', 'aplayer-setting'];

    for (const key of storageKeys) {
      let raw;
      try { raw = window.localStorage.getItem(key); } catch (_) { continue; }
      if (!raw) continue;

      try {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed)) {
          const entry = parsed.find(item => item && typeof item === 'object' && ('order' in item || 'loop' in item));
          if (entry) return entry;
        }

        if (parsed && typeof parsed === 'object') {
          if ('order' in parsed || 'loop' in parsed) return parsed;
          if (parsed.currentSettings && typeof parsed.currentSettings === 'object') return parsed.currentSettings;
        }
      } catch (error) {
        // Ignore malformed values and continue probing.
      }
    }

    return null;
  };

  const readMode = () => {
    let savedMode;
    try { savedMode = window.localStorage.getItem(MODE_STORAGE_KEY); } catch (_) { /* Storage may be disabled. */ }
    if (['list', 'random', 'single'].includes(savedMode)) return savedMode;

    const settings = readPlayerSettings();
    if (settings?.order === 'random') return 'random';
    if (settings?.loop === 'one') return 'single';

    return 'list';
  };

  const saveMode = mode => {
    try { window.localStorage.setItem(MODE_STORAGE_KEY, mode); } catch (_) { /* Storage may be disabled. */ }
  };

  const hidePlaylist = () => {
    const player = getPlayer();
    const list = getList();

    if (!player || !list) return;

    player.classList.add('aplayer-withlist');
    list.classList.add('aplayer-list-hide');
  };

  const showPlaylist = () => {
    const player = getPlayer();
    const list = getList();

    if (!player || !list) return;

    player.classList.add('aplayer-withlist');
    list.classList.remove('aplayer-list-hide');
  };

  const togglePlaylist = () => {
    const list = getList();
    if (!list) return;

    if (list.classList.contains('aplayer-list-hide')) {
      showPlaylist();
    } else {
      hidePlaylist();
    }

    syncCustomButtons();
  };

  const syncPlayButton = () => {
    const player = getPlayer();
    const playButton = document.querySelector('.music-player-action--play');
    if (!player || !playButton) return;

    const icon = playButton.querySelector('i');
    const isPlaying = window.blogMusicPlayer ? !window.blogMusicPlayer.audio.paused : false;

    icon.className = isPlaying ? 'fas fa-pause' : 'fas fa-play';
    playButton.setAttribute('title', isPlaying ? '暂停播放' : '继续播放');
    playButton.setAttribute('aria-label', isPlaying ? '暂停播放' : '继续播放');
  };

  const syncModeButton = () => {
    const modeButton = document.querySelector('.music-player-action--mode');
    if (!modeButton) return;

    const icon = modeButton.querySelector('i');
    const badge = modeButton.querySelector('.music-player-mode-badge');
    const mode = readMode();

    modeButton.dataset.mode = mode;
    badge.textContent = mode === 'single' ? '1' : '';

    if (mode === 'random') {
      icon.className = 'fas fa-shuffle';
      modeButton.setAttribute('title', '随机播放');
      modeButton.setAttribute('aria-label', '随机播放');
    } else {
      icon.className = 'fas fa-repeat';
      modeButton.setAttribute('title', mode === 'single' ? '单曲循环' : '列表循环');
      modeButton.setAttribute('aria-label', mode === 'single' ? '单曲循环' : '列表循环');
    }
  };

  const syncListButton = () => {
    const listButton = document.querySelector('.music-player-action--list');
    const list = getList();
    if (!listButton || !list) return;

    const expanded = !list.classList.contains('aplayer-list-hide');
    listButton.classList.toggle('is-active', expanded);
    listButton.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  };

  const syncCustomButtons = () => {
    syncPlayButton();
    syncModeButton();
    syncListButton();
  };

  const cycleMode = () => {
    const instance = window.blogMusicPlayer;
    const orderButton = getNativeButton('.aplayer-icon-order');
    const loopButton = getNativeButton('.aplayer-icon-loop');

    if (!instance || !orderButton || !loopButton) return;

    const currentMode = readMode();
    const nextMode = currentMode === 'list' ? 'random' : currentMode === 'random' ? 'single' : 'list';

    const desiredOrder = nextMode === 'random' ? 'random' : 'list';
    const desiredLoop = nextMode === 'single' ? 'one' : 'all';
    if (instance.options.order !== desiredOrder) orderButton.click();
    for (let attempt = 0; instance.options.loop !== desiredLoop && attempt < 3; attempt++) loopButton.click();

    saveMode(nextMode);
    syncModeButton();
  };

  const buildCustomControls = () => {
    const info = document.querySelector('.music-floating-player .aplayer-info');
    const controller = document.querySelector('.music-floating-player .aplayer-controller');
    const music = document.querySelector('.music-floating-player .aplayer-music');

    if (!info || !controller || !music || info.querySelector('.music-player-actions')) return;

    const actions = document.createElement('div');
    actions.className = 'music-player-actions';
    actions.innerHTML = [
      '<button class="music-player-action music-player-action--prev" type="button" title="上一首" aria-label="上一首"><i class="fas fa-backward-step"></i></button>',
      '<button class="music-player-action music-player-action--play" type="button" title="播放" aria-label="播放"><i class="fas fa-play"></i></button>',
      '<button class="music-player-action music-player-action--next" type="button" title="下一首" aria-label="下一首"><i class="fas fa-forward-step"></i></button>',
      '<button class="music-player-action music-player-action--mode" type="button" title="列表循环" aria-label="列表循环"><i class="fas fa-repeat"></i><span class="music-player-mode-badge"></span></button>',
      '<button class="music-player-action music-player-action--list" type="button" title="歌单列表" aria-label="歌单列表" aria-expanded="false"><i class="fas fa-list"></i></button>'
    ].join('');

    music.insertAdjacentElement('afterend', actions);

    const progress = controller.querySelector('.aplayer-bar-wrap');
    if (progress && !info.querySelector('.music-player-progress')) {
      const progressSlot = document.createElement('div');
      progressSlot.className = 'music-player-progress';
      progressSlot.appendChild(progress);
      info.appendChild(progressSlot);
    }

    actions.querySelector('.music-player-action--prev')?.addEventListener('click', () => {
      getNativeButton('.aplayer-icon-back')?.click();
    });

    actions.querySelector('.music-player-action--play')?.addEventListener('click', () => {
      // Trigger APlayer's main control directly. The smaller controller icon is
      // not consistently interactive across browsers and touch devices.
      const nativePlayButton = getNativeButton('.aplayer-pic .aplayer-button')
        || getNativeButton('.aplayer-icon-play');
      nativePlayButton?.click();
      window.setTimeout(syncPlayButton, 80);
    });

    actions.querySelector('.music-player-action--next')?.addEventListener('click', () => {
      getNativeButton('.aplayer-icon-forward')?.click();
    });

    actions.querySelector('.music-player-action--mode')?.addEventListener('click', cycleMode);

    actions.querySelector('.music-player-action--list')?.addEventListener('click', () => {
      togglePlaylist();
    });
  };

  const observePlayerState = () => {
    const player = getPlayer();
    if (!player || player.dataset.sidebarObserved === 'true') return;

    const observer = new MutationObserver(() => {
      syncCustomButtons();
    });

    observer.observe(player, {
      attributes: true,
      attributeFilter: ['class']
    });

    const nativePlayButton = getNativeButton('.aplayer-pic .aplayer-button');
    if (nativePlayButton) {
      observer.observe(nativePlayButton, {
        attributes: true,
        attributeFilter: ['class']
      });
    }

    player.dataset.sidebarObserved = 'true';
  };

  const hydratePlayerUi = () => {
    moveSidebarPlayer();
    buildCustomControls();
    hidePlaylist();
    saveMode(readMode());
    syncCustomButtons();
    observePlayerState();
  };

  const loadPlaylist = async card => {
    const cloud = card.querySelector('.music-cloud');
    const id = new URL(cloud.href).searchParams.get('id');
    const key = 'netease-' + id;
    const status = card.querySelector('.music-player-status');
    const details = card.querySelector('details');
    const valid = list => list?.id === id && typeof list.name === 'string' && list.name.trim() &&
      Array.isArray(list.tracks) && list.tracks.length && list.tracks.every(t =>
        /^\d+$/.test(t?.id) && typeof t.name === 'string' && t.name.trim() &&
        typeof t.artist === 'string' && t.artist.trim());

    const render = list => {
      cloud.querySelector('strong').textContent = list.name;
      details.querySelector('summary').textContent = '歌曲列表 · ' + list.tracks.length + ' 首';
      const links = list.tracks.map(track => {
        const link = document.createElement('a');
        link.href = 'https://music.163.com/song?id=' + track.id;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = track.name;
        const artist = document.createElement('small');
        artist.textContent = track.artist;
        link.appendChild(artist);
        return link;
      });
      details.querySelector('.music-tracks').replaceChildren(...links);
      details.hidden = false;
    };

    try {
      const cached = JSON.parse(localStorage.getItem(key));
      if (valid(cached)) render(cached);
    } catch (_) { /* Private browsing or malformed data. */ }
    status.hidden = !details.hidden;
    status.textContent = '正在加载歌单…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch('/data/' + key + '.json', { cache: 'no-cache', signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const list = await response.json();
      if (!valid(list)) throw new Error('歌单格式有误');
      render(list);
      status.hidden = true;
      try { localStorage.setItem(key, JSON.stringify(list)); } catch (_) { /* Storage is optional. */ }
    } catch (error) {
      status.hidden = false;
      status.textContent = details.hidden ? '列表加载失败，可直接打开网易云。' : '正在显示缓存歌单。';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '重试';
      retry.className = 'music-player-retry';
      retry.addEventListener('click', () => loadPlaylist(card), { once: true });
      status.appendChild(retry);
    } finally {
      clearTimeout(timer);
    }
  };

  const setupLocalPlayer = card => {
    const player = getPlayer();
    const shell = card.querySelector('.music-player-shell');
    const catalog = card.querySelector('.music-catalog');
    const toggle = card.querySelector('.music-toggle');
    const pick = card.querySelector('.music-pick');
    const input = card.querySelector('input[type=file]');
    let urls = [];

    const showLocal = local => {
      if (!local) window.blogMusicPlayer.pause();
      shell.hidden = !local;
      catalog.hidden = local;
      toggle.hidden = false;
      toggle.textContent = local ? '返回歌单' : '本地列表';
      pick.textContent = '选择文件';
    };
    toggle.addEventListener('click', () => showLocal(shell.hidden));
    pick.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const files = Array.from(input.files);
      input.value = '';
      if (!files.length) return;
      if (!window.APlayer) {
        pick.textContent = '播放器未加载，请刷新';
        return;
      }
      // APlayer inserts names into HTML templates.
      const label = document.createElement('span');
      const audio = files.map(file => {
        label.textContent = file.name.replace(/\.[^.]+$/, '');
        return { name: label.innerHTML, artist: '本地音乐', url: URL.createObjectURL(file), type: 'local-file' };
      });
      showLocal(true);
      if (window.blogMusicPlayer) {
        const instance = window.blogMusicPlayer;
        instance.pause();
        instance.list.clear();
        instance.list.add(audio);
        urls.forEach(url => URL.revokeObjectURL(url));
      } else {
        const mode = readMode();
        const instance = window.blogMusicPlayer = new APlayer({
          container: player,
          audio,
          customAudioType: {
            'local-file': (element, track) => {
              element.crossOrigin = 'anonymous';
              element.src = track.url;
            }
          },
          autoplay: false,
          theme: player.dataset.theme,
          order: mode === 'random' ? 'random' : 'list',
          loop: mode === 'single' ? 'one' : 'all',
          preload: 'none',
          volume: Number(player.dataset.volume),
          mutex: true,
          listFolded: true,
          listMaxHeight: player.dataset.listMaxHeight,
          lrcType: 0,
          storageName: 'metingjs'
        });
        for (const event of ['play', 'pause']) {
          instance.on(event, () => {
            player.classList.toggle('aplayer-playing', event === 'play');
            syncPlayButton();
          });
        }
        document.dispatchEvent(new CustomEvent('blog:music-ready'));
      }
      urls = audio.map(track => track.url);
      hydratePlayerUi();
    });
  };

  const mountPlayer = () => {
    moveSidebarPlayer();
    const card = getPlayerCard();
    if (!card || card.dataset.ready) return;
    card.dataset.ready = 'true';
    loadPlaylist(card);
    setupLocalPlayer(card);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPlayer, { once: true });
  } else {
    mountPlayer();
  }

  document.addEventListener('pjax:complete', mountPlayer);
  desktop.addEventListener('change', moveSidebarPlayer);
  document.addEventListener('keydown', event => {
    const card = getPlayerCard();
    if (event.key === 'Escape' && card?.classList.contains('is-open')) {
      card.classList.remove('is-open');
      const launcher = getLauncher();
      launcher.setAttribute('aria-expanded', 'false');
      launcher.focus();
    }
  });
})();
