(function () {
  var PATTERN = 'mvvm';

  class Observable {
    constructor(value) {
      this.value = value;
      this.listeners = [];
    }
    get() { return this.value; }
    set(value) {
      this.value = value;
      this.listeners.forEach(function (fn) { fn(value); });
    }
    subscribe(fn) {
      this.listeners.push(fn);
      fn(this.value);
    }
  }

  // ViewModel: состояние и команды, ничего не знает о DOM.
  class MvvmViewModel {
    constructor() {
      this.title = new Observable('');
      this.body = new Observable('');
      this.notes = new Observable([]);
      this.status = new Observable('');
    }

    async load() {
      try {
        this.notes.set(await AdminCommon.notes(PATTERN));
      } catch (error) {
        this.status.set(error.message);
      }
    }

    async save() {
      var title = this.title.get().trim();
      var body = this.body.get().trim();
      if (!title || !body) {
        this.status.set('Заполните заголовок и текст');
        return;
      }
      try {
        this.status.set('Сохраняем...');
        await AdminCommon.save(PATTERN, title, body);
        this.title.set('');
        this.body.set('');
        this.status.set('Сохранено через ViewModel');
        await this.load();
      } catch (error) {
        this.status.set(error.message);
      }
    }

    async remove(id) {
      try {
        await AdminCommon.remove(id);
        await this.load();
      } catch (error) {
        this.status.set(error.message);
      }
    }

    fillDemo() {
      this.title.set('Заметка из ViewModel');
      this.body.set('Этот текст задан кодом ViewModel — поле формы обновилось само.');
    }
  }

  // View: только привязки между DOM и Observable-свойствами.
  class MvvmView {
    constructor(vm) {
      this.vm = vm;
      this.form = document.getElementById('mvvm-form');
      this.title = document.getElementById('mvvm-title');
      this.body = document.getElementById('mvvm-body');
      this.status = document.getElementById('mvvm-status');
      this.fill = document.getElementById('mvvm-fill');
      this.bind();
    }

    bind() {
      var vm = this.vm;

      this.title.addEventListener('input', function () { vm.title.set(this.value); });
      this.body.addEventListener('input', function () { vm.body.set(this.value); });

      vm.title.subscribe(function (value) { this.title.value = value; }.bind(this));
      vm.body.subscribe(function (value) { this.body.value = value; }.bind(this));
      vm.status.subscribe(function (value) {
        this.status.textContent = value;
        this.status.className = 'status' + (value.indexOf('Сохранено') === 0 ? ' ok' : '');
      }.bind(this));
      vm.notes.subscribe(function (notes) {
        AdminCommon.renderNotes('mvvm-list', notes, function (id) { vm.remove(id); });
      });

      this.form.addEventListener('submit', function (event) {
        event.preventDefault();
        vm.save();
      });
      this.fill.addEventListener('click', function () { vm.fillDemo(); });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    AdminCommon.whoami('whoami');
    var vm = new MvvmViewModel();
    new MvvmView(vm);
    vm.load();
  });
})();
