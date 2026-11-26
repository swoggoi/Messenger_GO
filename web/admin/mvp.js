(function () {
  var PATTERN = 'mvp';

  // Model: только работа с данными.
  class MvpModel {
    load() { return AdminCommon.notes(PATTERN); }
    save(title, body) { return AdminCommon.save(PATTERN, title, body); }
    remove(id) { return AdminCommon.remove(id); }
  }

  // View: только DOM, никакой бизнес-логики.
  class MvpView {
    constructor() {
      this.form = document.getElementById('mvp-form');
      this.title = document.getElementById('mvp-title');
      this.body = document.getElementById('mvp-body');
      this.status = document.getElementById('mvp-status');
    }

    bind(presenter) {
      this.form.addEventListener('submit', function (event) {
        event.preventDefault();
        presenter.onSave(this.title.value.trim(), this.body.value.trim());
      }.bind(this));
    }

    renderNotes(notes, presenter) {
      AdminCommon.renderNotes('mvp-list', notes, function (id) { presenter.onDelete(id); });
    }

    setStatus(message, kind) {
      this.status.textContent = message;
      this.status.className = 'status' + (kind ? ' ' + kind : '');
    }

    clear() {
      this.title.value = '';
      this.body.value = '';
    }
  }

  // Presenter: связывает View и Model.
  class MvpPresenter {
    constructor(model, view) {
      this.model = model;
      this.view = view;
    }

    async init() {
      AdminCommon.whoami('whoami');
      this.view.bind(this);
      await this.refresh();
    }

    async refresh() {
      try {
        this.view.renderNotes(await this.model.load(), this);
      } catch (error) {
        this.view.setStatus(error.message, 'error');
      }
    }

    async onSave(title, body) {
      if (!title || !body) {
        this.view.setStatus('Заполните заголовок и текст', 'error');
        return;
      }
      try {
        this.view.setStatus('Сохраняем...', '');
        await this.model.save(title, body);
        this.view.clear();
        this.view.setStatus('Сохранено через Presenter', 'ok');
        await this.refresh();
      } catch (error) {
        this.view.setStatus(error.message, 'error');
      }
    }

    async onDelete(id) {
      try {
        await this.model.remove(id);
        await this.refresh();
      } catch (error) {
        this.view.setStatus(error.message, 'error');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    new MvpPresenter(new MvpModel(), new MvpView()).init();
  });
})();
