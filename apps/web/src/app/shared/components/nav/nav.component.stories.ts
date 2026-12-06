import { Component, inject, provideAppInitializer } from '@angular/core';
import {
  provideRouter,
  Router,
  withDisabledInitialNavigation,
  withHashLocation,
} from '@angular/router';
import type { Decorator, Meta, StoryObj } from '@storybook/angular-vite';
import { NavComponent } from './nav.component';
import type { NavItem } from './nav-item.interface';

/** Links shown in the nav stories. */
const items: NavItem[] = [
  { label: 'Send', route: '/send' },
  { label: 'Receive', route: '/receive' },
];

/** Empty component the stub routes render. */
@Component({ template: '' })
class StubRouteComponent {}

/** Routes the nav links point at, so the router can reach each one. */
const stubRoutes = [
  { path: 'send', component: StubRouteComponent },
  { path: 'receive', component: StubRouteComponent },
];

/**
 * Seeds the router URL so RouterLinkActive marks the matching link active.
 * @param url Path the router should show.
 * @returns Story decorator that supplies the router and navigates to the path.
 */
const withActiveRoute =
  (url: string): Decorator =>
  (story) => ({
    ...story(),
    applicationConfig: {
      providers: [
        provideRouter(stubRoutes, withHashLocation(), withDisabledInitialNavigation()),
        provideAppInitializer(() => {
          void inject(Router).navigateByUrl(url);
        }),
      ],
    },
  });

/** Navigation bar whose active link comes from the router. */
const meta: Meta<NavComponent> = {
  title: 'Shared/Nav',
  component: NavComponent,
  tags: ['autodocs'],
  args: {
    items,
    ariaLabel: 'Primary',
  },
};

export default meta;
/** One nav story. */
type Story = StoryObj<NavComponent>;

/** Send link active. */
export const SendActive: Story = {
  decorators: [withActiveRoute('/send')],
};

/** Receive link active. */
export const ReceiveActive: Story = {
  decorators: [withActiveRoute('/receive')],
};
