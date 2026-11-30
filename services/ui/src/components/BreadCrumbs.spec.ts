import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import BreadCrumbs from 'src/components/BreadCrumbs.vue';
import { quasarStubs } from 'src/test/stubs';

describe('BreadCrumbs', () => {
  it('renders each crumb label and link', () => {
    const wrapper = mount(BreadCrumbs, {
      props: {
        elements: [
          { label: 'Home', icon: 'home', to: '/' },
          { label: 'Tasks', to: '/tasks' },
        ],
      },
      global: { stubs: quasarStubs },
    });

    const links = wrapper.findAll('a');
    expect(links.map((link) => link.text())).toEqual(['Home', 'Tasks']);
    expect(links[1].attributes('href')).toBe('/tasks');
  });
});
