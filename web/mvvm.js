/* БипЧат — MVVM-слой для страницы настроек. */
(function () {
  'use strict';

  var LOCAL_PROFILE_KEY = 'bipchat:local-profile';
  var SETTINGS_KEY = 'bipchat:settings';

  function readJSON(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || 'null');
      return value && typeof value === 'object' ? value : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function Observable(initial) {
    this._value = initial;
    this._subscribers = [];
  }

  Observable.prototype.get = function () {
    return this._value;
  };

  Observable.prototype.set = function (next) {
    if (this._value === next) return;
    this._value = next;
    var subscribers = this._subscribers.slice();
    for (var i = 0; i < subscribers.length; i += 1) subscribers[i](next);
  };

  Observable.prototype.subscribe = function (handler) {
    this._subscribers.push(handler);
    handler(this._value);
    var self = this;
    return function () {
      var index = self._subscribers.indexOf(handler);
      if (index >= 0) self._subscribers.splice(index, 1);
    };
  };

  function SettingsViewModel() {
    var local = readJSON(LOCAL_PROFILE_KEY, {});
    var settings = readJSON(SETTINGS_KEY, {});

    this.displayName = new Observable(local.name || '');
    this.email = new Observable(local.email || '');
    this.compact = new Observable(!!settings.compact);
    this.status = new Observable('');
  }

  SettingsViewModel.prototype.toggleCompact = function () {
    this.compact.set(!this.compact.get());
    this.saveSettings();
  };

  SettingsViewModel.prototype.saveSettings = function () {
    var settings = readJSON(SETTINGS_KEY, {});
    settings.compact = this.compact.get();
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    this.status.set('Компактный режим сохранён.');
  };

  SettingsViewModel.prototype.saveLocal = function () {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify({
      name: this.displayName.get().trim(),
      email: this.email.get().trim()
    }));
    this.status.set('Локальные данные сохранены в этом браузере.');
  };

  SettingsViewModel.prototype.resetLocal = function () {
    localStorage.removeItem(LOCAL_PROFILE_KEY);
    this.displayName.set('');
    this.email.set('');
    this.status.set('Локальные данные сброшены.');
  };

  function parseBinding(value) {
    var result = {};
    String(value || '').split(',').forEach(function (part) {
      var pair = part.split(':');
      if (pair.length !== 2) return;
      result[pair[0].trim()] = pair[1].trim();
    });
    return result;
  }

  function bindElement(element, vm) {
    var bindings = parseBinding(element.getAttribute('data-bind'));

    Object.keys(bindings).forEach(function (type) {
      var name = bindings[type];

      if (type === 'click') {
        var command = vm[name];
        if (typeof command === 'function') {
          element.addEventListener('click', function () { command.call(vm); });
        }
        return;
      }

      var observable = vm[name];
      if (!observable || typeof observable.subscribe !== 'function') return;

      if (type === 'value') {
        if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') return;
        observable.subscribe(function (value) {
          var next = value == null ? '' : String(value);
          if (element.value !== next) element.value = next;
        });
        element.addEventListener('input', function () { observable.set(element.value); });
        element.addEventListener('change', function () { observable.set(element.value); });
        return;
      }

      if (type === 'checked') {
        observable.subscribe(function (value) {
          element.classList.toggle('on', !!value);
          element.setAttribute('aria-checked', value ? 'true' : 'false');
        });
        return;
      }

      if (type === 'text') {
        observable.subscribe(function (value) {
          element.textContent = value == null ? '' : String(value);
        });
      }
    });
  }

  function bind(root, vm) {
    var elements = (root || document).querySelectorAll('[data-bind]');
    for (var i = 0; i < elements.length; i += 1) bindElement(elements[i], vm);
  }

  function create(root) {
    var vm = new SettingsViewModel();
    bind(root || document, vm);
    window.settingsVM = vm;
    return vm;
  }

  window.BipMVVM = {
    Observable: Observable,
    SettingsViewModel: SettingsViewModel,
    bind: bind,
    create: create
  };
})();
