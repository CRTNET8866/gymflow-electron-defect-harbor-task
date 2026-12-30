'use strict';

/* Renderer bootstrap: builds the model over window.gymflow and paints the
 * summary line and the history list. Nothing here is tested directly; the
 * model in app.js is. */
(function () {
  if (typeof window === 'undefined' || !window.gymflow) {
    return;
  }
  const model = window.createAppModel(window.gymflow);

  function paint(view) {
    const summary = document.getElementById('summary');
    const list = document.getElementById('history');
    if (summary) {
      summary.textContent = view.empty
        ? 'No check-ins yet'
        : `${view.total} check-ins${view.filterTag ? ` tagged ${view.filterTag}` : ''}`;
    }
    if (list) {
      list.innerHTML = '';
      for (const row of view.rows) {
        const item = document.createElement('li');
        item.textContent = `${row.date} · ${row.title} · ${row.tag}`;
        list.appendChild(item);
      }
    }
  }

  model.refresh().then(paint);

  window.gymflowModel = model;
  window.gymflowPaint = paint;
})();
