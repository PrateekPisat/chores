export const quasarStubs = {
  QDialog: {
    name: 'QDialog',
    props: ['modelValue'],
    emits: ['hide', 'before-show'],
    template: '<div v-if="modelValue" class="dialog"><slot /></div>',
  },
  QCard: { template: '<div><slot /></div>' },
  QCardSection: { template: '<div><slot /></div>' },
  QCardActions: { template: '<div><slot /></div>' },
  QForm: {
    name: 'QForm',
    emits: ['submit', 'reset'],
    template:
      '<form @submit.prevent="$emit(\'submit\')" @reset.prevent="$emit(\'reset\')"><slot /></form>',
  },
  QInput: {
    name: 'QInput',
    props: ['modelValue', 'label', 'placeholder', 'error', 'errorMessage'],
    emits: ['update:modelValue', 'blur', 'keypress'],
    template:
      '<label>{{ label || placeholder }}<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" @blur="$emit(\'blur\')" @keypress="$emit(\'keypress\', $event)" /><span class="error">{{ errorMessage }}</span><slot name="append" /><slot name="prepend" /></label>',
  },
  QSelect: {
    name: 'QSelect',
    props: ['modelValue', 'options', 'label'],
    emits: ['update:modelValue', 'blur'],
    template:
      '<label>{{ label }}<select :aria-label="label || \'select\'" @change="$emit(\'update:modelValue\', $event.target.value)" @blur="$emit(\'blur\')"><option v-for="opt in options || []" :key="opt.id || opt.userId || opt" :value="opt.id || opt.userId || opt">{{ opt.name || opt }}</option></select></label>',
  },
  QBtn: {
    name: 'QBtn',
    props: ['label', 'disable', 'disabled', 'loading', 'type'],
    emits: ['click'],
    template:
      '<button :type="type || \'button\'" :disabled="disable || disabled || loading" @click="$emit(\'click\')">{{ label }}<slot /></button>',
  },
  QIcon: {
    name: 'QIcon',
    props: ['name'],
    emits: ['click'],
    template: '<button type="button" class="icon" :data-icon="name" @click="$emit(\'click\')" />',
  },
  QList: { template: '<ul><slot /></ul>' },
  QItem: {
    props: ['to', 'disable'],
    template:
      '<li :data-disable="String(!!disable)"><slot /></li>',
  },
  QItemSection: { template: '<span><slot /></span>' },
  QItemLabel: { template: '<span><slot /></span>' },
  QAvatar: { template: '<span><slot /></span>' },
  QSpace: true,
  QSeparator: true,
  QMenu: { template: '<div><slot /></div>' },
  QDrawer: {
    name: 'QDrawer',
    props: ['modelValue'],
    template: '<nav v-if="modelValue"><slot /></nav>',
  },
  QBreadcrumbs: { template: '<nav><slot name="separator" /><slot /></nav>' },
  QBreadcrumbsEl: {
    props: ['label', 'icon', 'to'],
    template: '<a :href="to">{{ label }}</a>',
  },
  QPopupProxy: { template: '<div><slot /></div>' },
  QDate: true,
  QCheckbox: true,
  QBadge: true,
};
