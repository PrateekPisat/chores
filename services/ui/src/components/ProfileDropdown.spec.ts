import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ProfileDropdown from 'src/components/ProfileDropdown.vue';
import { AppUser } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const user: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: 'https://example.com/ada.png',
  nickname: 'ada',
};

function mountDropdown(profile: AppUser = user) {
  return mount(ProfileDropdown, {
    props: { user: profile },
    global: { stubs: quasarStubs, directives: { closePopup: () => undefined } },
  });
}

describe('ProfileDropdown', () => {
  it('shows the user name and picture', () => {
    const wrapper = mountDropdown();

    expect(wrapper.text()).toContain('Ada Lovelace');
    expect(wrapper.get('img').attributes('src')).toBe(user.picture);
  });

  it('shows an account icon when the user has no picture', () => {
    const wrapper = mountDropdown({ ...user, picture: null, firstName: '', lastName: '' });

    expect(wrapper.text().trim()).toBe('Logout');
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.get('.icon').attributes('data-icon')).toBeTruthy();
  });

  it('emits logout', async () => {
    const wrapper = mountDropdown();

    const logout = wrapper.findAll('button').find((button) => button.text() === 'Logout');
    await logout?.trigger('click');

    expect(wrapper.emitted('logout')).toHaveLength(1);
  });
});
