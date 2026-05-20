(function setupUI() {
  const menuButton = document.getElementById('userMenuButton');
  const menu = document.getElementById('userMenu');

  if (menuButton && menu) {
    menuButton.addEventListener('click', () => {
      menu.classList.toggle('hidden');
    });

    document.addEventListener('click', (event) => {
      if (!menu.contains(event.target) && !menuButton.contains(event.target)) {
        menu.classList.add('hidden');
      }
    });
  }

  const destructiveButtons = document.querySelectorAll('[data-confirm="true"]');
  destructiveButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      const allow = window.confirm('Esta accion no se puede deshacer. Deseas continuar?');
      if (!allow) {
        event.preventDefault();
      }
    });
  });

  const iconPicker = document.querySelector('[data-icon-picker="true"]');
  if (iconPicker) {
    const iconSelect = iconPicker.querySelector('select[name="icono"]');
    const toggleButton = iconPicker.querySelector('[data-icon-picker-toggle="true"]');
    const iconMenu = iconPicker.querySelector('[data-icon-picker-menu="true"]');
    const iconOptions = iconPicker.querySelectorAll('[data-icon-value]');

    function closeIconMenu() {
      iconMenu.classList.add('hidden');
    }

    function openIconMenu() {
      iconMenu.classList.remove('hidden');
    }

    function renderSelectedIcon(iconValue) {
      if (!toggleButton) {
        return;
      }

      if (!iconValue) {
        toggleButton.innerHTML = '<span class="text-sm text-kpi-2">Selecciona un icono</span>';
        return;
      }

      toggleButton.innerHTML = `<i class="fa-solid ${iconValue} text-kpi-3 text-lg"></i>`;
    }

    function updateSelectedIcon(iconValue) {
      if (!iconSelect) {
        return;
      }

      iconSelect.value = iconValue || '';
      renderSelectedIcon(iconSelect.value);

      iconOptions.forEach((option) => {
        const isSelected = option.dataset.iconValue === iconSelect.value;
        option.classList.toggle('border-kpi-3', isSelected);
        option.classList.toggle('bg-kpi-9', isSelected);
      });
    }

    if (toggleButton && iconMenu && iconSelect) {
      toggleButton.addEventListener('click', () => {
        iconMenu.classList.contains('hidden') ? openIconMenu() : closeIconMenu();
      });

      iconOptions.forEach((option) => {
        option.addEventListener('click', () => {
          updateSelectedIcon(option.dataset.iconValue || '');
          closeIconMenu();
        });
      });

      document.addEventListener('click', (event) => {
        if (!iconPicker.contains(event.target)) {
          closeIconMenu();
        }
      });

      updateSelectedIcon(iconSelect.value);
    }
  }
})();
