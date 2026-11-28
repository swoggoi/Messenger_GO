(function () {
  var PATTERN = 'mvc';

  // Model: состояние приложения и доступ к API.
  class MvcModel {
    constructor() {
      this.notes = [];
      this.status = '';
    }

    async load() {
      this.notes = await AdminCommon.notes(PATTERN);
    }

    async add(title, body) {
      await AdminCommon.save(PATTERN, title, body);
      await this.load();
    }

    async remove(id) {
      await AdminCommon.remove(id);
      await this.load();
    }
  }

  // View: отображение модели и передача событий контроллеру.
  class MvcView {
    constructor() {
      this.form = document.getElementById('mvc-form');
      this.title = document.getElementById('mvc-title');
      this.body = document.getElementById('mvc-body');
      this.status = document.getElementById('mvc-status');
    }

    bind(controller) {
      this.form.addEventListener('submit', function (event) {
        event.preventDefault();
        controller.save(this.title.value.trim(), this.body.value.trim());
      }.bind(this));
    }

    render(model, controller) {
      this.status.textContent = model.status;
      AdminCommon.renderNotes('mvc-list', model.notes, function (id) { controller.remove(id); });
    }

    clearInputs() {
      this.title.value = '';
      this.body.value = '';
    }
  }

  // Controller: обрабатывает действия пользователя.
  class MvcController {
    constructor(model, view) {
      this.model = model;
      this.view = view;
    }

    async init() {
      AdminCommon.whoami('whoami');
      this.view.bind(this);
      await this.load();
    }

    async load() {
      try {
        await this.model.load();
      } catch (error) {
        this.model.status = error.message;
      }
      this.view.render(this.model, this);
    }

    async save(title, body) {
      if (!title || !body) {
        this.model.status = 'Заполните заголовок и текст';
        this.view.render(this.model, this);
        return;
      }
      try {
        this.model.status = 'Сохраняем...';
        this.view.render(this.model, this);
        await this.model.add(title, body);
        this.model.status = 'Сохранено через Controller';
        this.view.clearInputs();
      } catch (error) {
        this.model.status = error.message;
      }
      this.view.render(this.model, this);
    }

    async remove(id) {
      try {
        await this.model.remove(id);
      } catch (error) {
        this.model.status = error.message;
      }
      this.view.render(this.model, this);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    new MvcController(new MvcModel(), new MvcView()).init();
  });
})();
