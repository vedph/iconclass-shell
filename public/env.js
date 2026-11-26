// https://www.jvandemo.com/how-to-use-environment-variables-to-configure-your-angular-application-without-a-rebuild/
(function (window) {
  window.__env = window.__env || {};

  window.__env.apiUrl = "http://localhost:5299/api/";
  window.__env.version = "0.0.1";
  // UI branding: staging, dev, production (default)
  window.__env.branding = "production";
})(this);
