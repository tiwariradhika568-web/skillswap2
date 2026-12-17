export const getJitsiDomain = (apiDomain) =>
  import.meta.env.VITE_JITSI_DOMAIN || apiDomain || 'meet.jit.si';

export const buildJitsiOptions = ({ domain, roomName, displayName, parentNode }) => ({
  roomName,
  parentNode,
  width: '100%',
  height: '100%',
  userInfo: { displayName },
  configOverwrite: {
    prejoinPageEnabled: true,
    disableDeepLinking: true,
  },
  interfaceConfigOverwrite: {
    MOBILE_APP_PROMO: false,
    SHOW_JITSI_WATERMARK: false,
  },
  config: { hosts: { domain } },
});

export const loadJitsiScript = (domain) => new Promise((resolve, reject) => {
  if (window.JitsiMeetExternalAPI) return resolve();
  const existing = document.querySelector('script[data-jitsi-external-api]');
  if (existing) {
    existing.addEventListener('load', resolve, { once: true });
    existing.addEventListener('error', reject, { once: true });
    return;
  }
  const script = document.createElement('script');
  script.src = `https://${domain}/external_api.js`;
  script.async = true;
  script.dataset.jitsiExternalApi = 'true';
  script.onload = resolve;
  script.onerror = () => reject(new Error('Unable to load the video meeting service.'));
  document.head.appendChild(script);
});
