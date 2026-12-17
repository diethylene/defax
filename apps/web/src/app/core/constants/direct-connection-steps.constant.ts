/** Steps that may restore a direct connection, in the order to try them. */
export const DIRECT_CONNECTION_STEPS: readonly string[] = [
  'Turn off any VPN or proxy, then check again.',
  "Try another network. Home Wi-Fi or a phone hotspot often works where work, school, or public Wi-Fi doesn't.",
  "Ask your IT team to allow outbound UDP traffic, if you're on a managed network.",
  "The other person's network counts too. They can check their status at the bottom of their screen.",
];
