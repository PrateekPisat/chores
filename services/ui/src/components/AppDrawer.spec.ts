import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AppDrawer from 'src/components/AppDrawer.vue';
import { quasarStubs } from 'src/test/stubs';

const links = [
  { label: 'Home', icon: 'home', to: { name: 'home' }, exact: true },
  { label: 'Tasks', icon: 'task', to: { name: 'tasks' }, disable: true },
];

describe('AppDrawer', () => {
  it('shows the navigation links', () => {
    const wrapper = mount(AppDrawer, {
      props: { modelValue: true, links },
      global: { stubs: quasarStubs },
    });

    expect(wrapper.text()).toContain('Home');
    expect(wrapper.text()).toContain('Tasks');
    expect(wrapper.findAll('li')[1].attributes('data-disable')).toBe('true');
  });

  it('hides the links when the drawer is closed', () => {
    const wrapper = mount(AppDrawer, {
      props: { modelValue: false, links },
      global: { stubs: quasarStubs },
    });

    expect(wrapper.text()).toBe('');
  });
});
