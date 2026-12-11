import type { Environment } from './environment.interface';
import { ENVIRONMENT_DEFAULTS } from './environment-defaults.constant';

/** Settings for production builds. */
export const environment: Environment = {
  ...ENVIRONMENT_DEFAULTS,
  apiBaseUrl: 'https://api.defax.axelson.gg',
};
