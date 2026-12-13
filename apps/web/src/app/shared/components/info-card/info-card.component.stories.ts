import { provideIcons } from '@ng-icons/core';
import { lucideServer, lucideShieldCheck } from '@ng-icons/lucide';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { InfoCardComponent } from './info-card.component';

/** Info card with the icons the help page provides. */
const meta: Meta<InfoCardComponent> = {
  title: 'Shared/InfoCard',
  component: InfoCardComponent,
  applicationConfig: {
    providers: [provideIcons({ lucideShieldCheck, lucideServer })],
  },
};

export default meta;

/** Shield icon, as the verification card shows it. */
export const Verification: StoryObj<InfoCardComponent> = {
  args: {
    title: 'Why compare a verification number?',
    description:
      "Both screens show the same number only if nobody sits between you. Reading it to each other takes a few seconds and confirms you're connected to the right person.",
    icon: 'lucideShieldCheck',
  },
};

/** Server icon, as the relay card shows it. */
export const Relay: StoryObj<InfoCardComponent> = {
  args: {
    title: 'What if a relay is used?',
    description:
      'If a network blocks direct connections, the transfer passes through a relay server. The file is encrypted before it leaves your device.',
    icon: 'lucideServer',
  },
};
