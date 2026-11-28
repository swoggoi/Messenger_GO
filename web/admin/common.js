window.AdminCommon = (function () {
  var API = '/api/v1/admin';

  function token() {
    return localStorage.getItem('token') || '';
  }

  async function request(path, options) {
    options = options || {};
    var headers = Object.assign({
      'Authorization': 'Bearer ' + token(),
      'Content-Type': 'application/json'
    }, options.headers || {});
    var res = await fetch(API + path, Object.assign({}, options, { headers: headers }));

    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      throw new Error((data && data.error) || ('HTTP ' + res.status));
    }
    return data;
  }

  async function me() {
    var res = await fetch('/api/v1/users/me', {
      headers: { 'Authorization': 'Bearer ' + token() }
    });
    if (!res.ok) throw new Error('Не удалось проверить пользователя');
    var user = await res.json();
    if (user.role !== 'admin') {
      window.location.replace('/login.html');
      throw new Error('Недостаточно прав');
    }
    return user;
  }

  async function whoami(elementID) {
    var el = document.getElementById(elementID);
    if (!el) return;
    try {
      var user = await me();
      el.textContent = user.name || user.username;
    } catch (e) {
      el.textContent = 'Доступ только для админа';
    }
  }

  function notes(pattern) {
    return request('/notes?pattern=' + encodeURIComponent(pattern));
  }

  function save(pattern, title, body) {
    return request('/notes', {
      method: 'POST',
      body: JSON.stringify({ pattern: pattern, title: title, body: body })
    });
  }

  function remove(id) {
    return request('/notes/' + encodeURIComponent(id), { method: 'DELETE' });
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatDate(value) {
    var d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('ru-RU');
  }

  function renderNotes(containerID, items, onDelete) {
    var container = document.getElementById(containerID);
    if (!container) return;
    container.innerHTML = '';
    if (!items || items.length === 0) {
      container.innerHTML = '<div class="empty">Записей пока нет.</div>';
      return;
    }
    items.forEach(function (note) {
      var node = document.createElement('div');
      node.className = 'note';
      node.innerHTML =
        '<div class="note-head">' +
          '<div><span class="note-title">' + escapeHTML(note.title) + '</span> ' +
            '<span class="badge">' + escapeHTML(note.pattern.toUpperCase()) + '</span></div>' +
          '<div class="note-meta">' + escapeHTML(formatDate(note.created_at)) + '</div>' +
        '</div>' +
        '<p class="note-body">' + escapeHTML(note.body) + '</p>' +
        '<div class="actions" style="margin-top:12px">' +
          '<button class="btn danger" type="button">Удалить</button>' +
        '</div>';
      node.querySelector('button').addEventListener('click', function () { onDelete(note.id); });
      container.appendChild(node);
    });
  }

  return {
    me: me,
    whoami: whoami,
    notes: notes,
    save: save,
    remove: remove,
    renderNotes: renderNotes,
    escapeHTML: escapeHTML
  };
})();
