window.Config = {
  apiUrl: (window.CONFIG_LOCAL && window.CONFIG_LOCAL.apiUrl) || "",
  klucze: (window.CONFIG_LOCAL && window.CONFIG_LOCAL.klucze) || {},
  marzaDomyslna: (window.CONFIG_LOCAL && typeof window.CONFIG_LOCAL.marzaDomyslna === "number") ? window.CONFIG_LOCAL.marzaDomyslna : 0.3
};