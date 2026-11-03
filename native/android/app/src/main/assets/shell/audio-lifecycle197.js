(function () {
  'use strict';
  if (window.__ANDROID_AUDIO149X?.version === 197) return;
  const a = window.__ANDROID_AUDIO149X = {
    version: 197, contexts: new Set(), media: new Set(), resume: new Set(), paused: false
  };
  const wrappers = new WeakMap(), suspending = new WeakMap();
  function forget(c) { a.contexts.delete(c); a.resume.delete(c); suspending.delete(c); }
  function suspend(c) {
    if (c.state !== 'running') return;
    a.resume.add(c);
    if (!suspending.has(c)) {
      try {
        const pending = Promise.resolve(c.suspend()).catch(() => {}).finally(() => suspending.delete(c));
        suspending.set(c, pending);
      } catch (_) {}
    }
  }
  function track(c) {
    a.contexts.add(c);
    const changed = () => {
      if (c.state === 'closed') { forget(c); c.removeEventListener('statechange', changed); }
      else if (a.paused) suspend(c);
    };
    c.addEventListener('statechange', changed);
    if (a.paused) suspend(c);
    return c;
  }
  for (const key of ['AudioContext', 'webkitAudioContext']) {
    const Base = window[key];
    if (!Base) continue;
    let Wrapped = wrappers.get(Base);
    if (!Wrapped) {
      Wrapped = function () {
        if (!new.target) throw new TypeError('AudioContext requires new');
        return track(Reflect.construct(Base, Array.from(arguments), new.target));
      };
      Wrapped.prototype = Base.prototype;
      Object.setPrototypeOf(Wrapped, Base);
      wrappers.set(Base, Wrapped);
    }
    window[key] = Wrapped;
  }
  a.pause = function () {
    a.paused = true;
    for (const c of a.contexts) {
      if (c.state === 'closed') forget(c);
      else suspend(c);
    }
    for (const el of document.querySelectorAll('audio,video')) {
      if (!el.paused) { a.media.add(el); el.pause(); }
    }
  };
  a.restore = function () {
    a.paused = false;
    const contexts = [...a.resume], media = [...a.media];
    a.resume.clear(); a.media.clear();
    for (const c of contexts) {
      Promise.resolve(suspending.get(c)).then(() => {
        if (c.state === 'closed') forget(c);
        else if (a.paused) a.resume.add(c);
        else if (c.state === 'suspended') return c.resume();
      }).catch(() => {});
    }
    for (const el of media) if (el.isConnected) {
      try { const pending = el.play(); if (pending) pending.catch(() => {}); } catch (_) {}
    }
  };
  let contextLost = false;
  document.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    if (contextLost) return;
    contextLost = true;
    location.href = 'https://appassets.androidplatform.net/webgl-lost';
  }, true);
})();
