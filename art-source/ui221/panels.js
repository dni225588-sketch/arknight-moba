// The live score table is also the final report. Derive its display state
// from the existing localized result without a timer or a second game model.
(() => {
  function connect() {
    const board = document.getElementById('matchBoard');
    const subtitle = document.getElementById('scoreSubtitle');
    if (!board || !subtitle) return false;
    if (board.dataset.ui221Ready) return true;
    board.dataset.ui221Ready = 'true';
    function sync() {
      const status = subtitle.textContent.split(' · ').find(s => s === '胜利' || s === '失败') || '';
      if (board.dataset.outcome221 !== status) board.dataset.outcome221 = status;
    }
    // The gameplay keyboard handler stops once a winner exists. Keep the
    // displayed shortcut usable only on the open final report.
    window.addEventListener('keydown', event => {
      if (board.hidden || !board.dataset.outcome221 || event.defaultPrevented || event.isComposing ||
          event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          !['Tab','Escape'].includes(event.code) ||
          event.target?.closest?.('input,textarea,select,[contenteditable=true],[role=textbox]')) return;
      const close = board.querySelector('#scoreClose');
      if (!close?.getClientRects().length) return;
      event.preventDefault();
      close.click();
    });
    const updates = new MutationObserver(sync);
    function watch() {
      updates.disconnect();
      if (board.hidden) return;
      sync();
      updates.observe(subtitle, { childList: true, characterData: true, subtree: true });
    }
    new MutationObserver(watch).observe(board, { attributes: true, attributeFilter: ['hidden'] });
    watch();
    return true;
  }
  function mount() {
    if (connect()) return;
    const init = new MutationObserver(() => { if (connect()) init.disconnect(); });
    init.observe(document.body, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
