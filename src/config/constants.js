const CATALOG_TYPES = {
  departments: {
    key: 'departments',
    label: 'Departamentos'
  },
  roles: {
    key: 'roles',
    label: 'Roles'
  },
  kpi_categories: {
    key: 'kpi_categories',
    label: 'Categorias KPI'
  },
  groups: {
    key: 'groups',
    label: 'Grupos'
  }
};

const KPI_ICON_GROUPS = [
  {
    key: 'finanzas',
    label: 'Finanzas',
    icons: ['fa-coins', 'fa-sack-dollar', 'fa-hand-holding-dollar', 'fa-chart-line', 'fa-percent']
  },
  {
    key: 'personas',
    label: 'Personas',
    icons: ['fa-users', 'fa-briefcase', 'fa-building', 'fa-award', 'fa-star']
  },
  {
    key: 'operacion',
    label: 'Operacion',
    icons: ['fa-boxes-stacked', 'fa-industry', 'fa-store', 'fa-truck', 'fa-helmet-safety', 'fa-gears']
  },
  {
    key: 'analisis',
    label: 'Analisis',
    icons: ['fa-chart-column', 'fa-chart-pie', 'fa-gauge-high', 'fa-bullseye']
  },
  {
    key: 'tiempo',
    label: 'Tiempo y control',
    icons: ['fa-calendar-days', 'fa-clock', 'fa-arrow-trend-up', 'fa-arrow-trend-down', 'fa-shield-halved']
  }
];

const KPI_ICON_OPTIONS = Array.from(new Set(KPI_ICON_GROUPS.flatMap((group) => group.icons)));

const KPI_FREQUENCY_OPTIONS = ['diario', 'semanal', 'mensual', 'anual'];
const KPI_FORMAT_OPTIONS = ['numero', 'fecha', 'porcentaje'];
const KPI_DIRECTION_OPTIONS = ['arriba', 'abajo', 'no'];
const KPI_AGGREGATION_OPTIONS = ['suma', 'promedio'];
const KPI_TYPE_OPTIONS = ['captura', 'gestion'];

const DEFAULT_LOGIN = {
  correo: 'admin@kpi.local',
  password: 'Admin123!'
};

module.exports = {
  CATALOG_TYPES,
  DEFAULT_LOGIN,
  KPI_ICON_GROUPS,
  KPI_ICON_OPTIONS,
  KPI_FREQUENCY_OPTIONS,
  KPI_FORMAT_OPTIONS,
  KPI_DIRECTION_OPTIONS,
  KPI_AGGREGATION_OPTIONS,
  KPI_TYPE_OPTIONS
};
