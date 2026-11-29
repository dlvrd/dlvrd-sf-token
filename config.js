// Public configuration. Nothing here is secret: with PKCE there is no client
// secret, and an External Client App's consumer key is designed to be public.
// Each org's loginHost must also appear in connect-src in index.html's CSP.
window.SF_TOKEN_CONFIG = {
  // Must equal each app's Callback URL exactly, trailing slash included.
  redirectUri: 'https://dlvrd.github.io/dlvrd-sf-token/',
  scope: 'api',
  orgs: {
    production: {
      label: 'Production',
      loginHost: 'https://dlvrd.my.salesforce.com',
      // External Client App DLVRD_Remote_Token in production (10 Nov 2026).
      clientId: '3MVG9U65ySgtae72Dik6fNf9P1adtUmFLnv6EQ8rLsBtJll85KvH8xQ5IoQPNAihrIeoXoskymQ=='
    },
    sandbox: {
      label: 'Sandbox',
      loginHost: 'https://dlvrd--sandbox.sandbox.my.salesforce.com',
      // The sandbox copy of DLVRD_Remote_Token. Until its Consumer Key is set,
      // the Sandbox button refuses with "not configured yet".
      clientId: 'REPLACE_WITH_SANDBOX_CONSUMER_KEY'
    }
  }
};
