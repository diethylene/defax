import type { Environment } from './environment.interface';
import { ENVIRONMENT_DEFAULTS } from './environment-defaults.constant';

/** Settings for local development and tests. */
export const environment: Environment = {
  ...ENVIRONMENT_DEFAULTS,
  apiBaseUrl: '',
};
