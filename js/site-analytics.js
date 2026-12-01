(() => {
  const token = window.ecgSiteServices?.webAnalyticsToken;
  if (!/^[a-f0-9]{32}$/i.test(token || "") || window.top !== window ||
      location.hostname !== "dormandel.github.io" ||
      !/^\/12-Lead-ECG-Generator-HTML\/(?:mobile\/)?(?:index\.html)?$/.test(location.pathname)) return;

  const mode = new URLSearchParams(location.search).get("view");
  if (new URLSearchParams(location.search).get("studio")==="1" || mode === "preview" || window.ECGLayout?.resolvedView() !== document.documentElement.dataset.layout) return;

  const beacon = document.createElement("script");
  beacon.type = "module";
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.dataset.cfBeacon = JSON.stringify({ token, spa: false });
  document.head.append(beacon);
})();
