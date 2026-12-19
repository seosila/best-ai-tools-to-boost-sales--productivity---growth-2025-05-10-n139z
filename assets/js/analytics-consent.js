/* SellBetterAI Google tag: basic consent mode, production only. */
(() => {
  'use strict';
  if (location.hostname !== 'sellbetterai.com' || window.__sbAnalyticsInstalled) return;
  window.__sbAnalyticsInstalled = true;
  const container = 'GTM-5XN5VJCC';
  const key = 'sb.analyticsConsent.v1';
  const ttl = 180 * 24 * 60 * 60 * 1000;
  let loaded = false;
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && (v.choice === 'granted' || v.choice === 'denied') && Date.now() < v.expires ? v.choice : null;
    } catch { return null; }
  };
  let choice = read();
  const consent = (analytics) => ({
    analytics_storage: analytics, ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  const start = () => {
    if (loaded || choice !== 'granted') return;
    if (document.querySelector('script[src*="googletagmanager.com/gtm.js"],script[src*="googletagmanager.com/gtag/js"]')) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag(){ window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', consent('denied'));
    window.gtag('consent', 'update', consent('granted'));
    window.gtag('js', new Date());
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
    script.id = 'sb-google-tag';
    document.head.appendChild(script);
  };
  if (choice === 'granted') start();
  const copy = {
    en: {heading:'Analytics cookies',text:'May we use Google Analytics to understand how visitors use SellBetterAI? Analytics is optional. Your choice does not affect access to the site.',accept:'Accept analytics',reject:'Reject analytics',settings:'Cookie settings',privacy:'Privacy policy',url:'/privacy.html'},
    de: {heading:'Analyse-Cookies',text:'Dürfen wir Google Analytics verwenden, um zu verstehen, wie SellBetterAI genutzt wird? Die Analyse ist freiwillig. Ihre Wahl hat keinen Einfluss auf den Zugang zur Website.',accept:'Analyse akzeptieren',reject:'Analyse ablehnen',settings:'Cookie-Einstellungen',privacy:'Datenschutzerklärung',url:'/de/datenschutz/'},
    fr: {heading:'Cookies de mesure d’audience',text:'Pouvons-nous utiliser Google Analytics pour comprendre comment SellBetterAI est utilisé ? La mesure d’audience est facultative. Votre choix ne change pas l’accès au site.',accept:'Accepter la mesure',reject:'Refuser la mesure',settings:'Paramètres des cookies',privacy:'Confidentialité',url:'/fr/confidentialite/'}
  };
  const button = (label, cls) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; return b;
  };
  const removeCookies = () => {
    for (const raw of document.cookie.split(';')) {
      const name = raw.split('=')[0].trim();
      if (!/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name)) continue;
      for (const domain of ['', '; Domain=sellbetterai.com', '; Domain=.sellbetterai.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain;
      }
    }
  };
  window.addEventListener('storage', (event) => {
    if (event.key !== key) return;
    const next = read();
    if (loaded && next !== 'granted') {
      choice = next; removeCookies();
      window.gtag('consent','update',consent('denied'));
      location.reload();
    }
  });
  function mount() {
    const c = copy[(document.documentElement.lang || 'en').slice(0,2)] || copy.en;
    const region = document.createElement('section');
    region.className = 'sb-analytics-consent'; region.hidden = true;
    region.setAttribute('role','region'); region.setAttribute('aria-labelledby','sb-analytics-title');
    const heading = document.createElement('h2'); heading.id = 'sb-analytics-title'; heading.textContent = c.heading;
    const body = document.createElement('p'); body.textContent = c.text + ' ';
    const privacy = document.createElement('a'); privacy.href = c.url; privacy.textContent = c.privacy; body.appendChild(privacy);
    const actions = document.createElement('div'); actions.className = 'sb-analytics-actions';
    const reject = button(c.reject,'sb-analytics-choice');
    const accept = button(c.accept,'sb-analytics-choice');
    actions.append(reject, accept); region.append(heading,body,actions);
    const settings = button(c.settings,'sb-analytics-settings');
    settings.setAttribute('aria-expanded','false');
    settings.setAttribute('aria-controls','sb-analytics-panel'); region.id = 'sb-analytics-panel';
    const footer = document.querySelector('.sb-footer') || document.querySelector('footer') || document.body;
    footer.appendChild(settings); document.body.appendChild(region);
    const show = (visible, focus = false) => {
      region.hidden = !visible; settings.setAttribute('aria-expanded',String(visible));
      if (visible && focus) reject.focus();
    };
    const decide = (next) => {
      choice = next;
      try { localStorage.setItem(key,JSON.stringify({choice,expires:Date.now()+ttl})); } catch {}
      show(false); 
      if (next === 'granted') start();
      else {
        removeCookies();
        if (loaded) {
          window.gtag('consent','update',consent('denied'));
          location.reload();
        }
      }
      settings.focus({preventScroll:true});
    };
    reject.addEventListener('click',() => decide('denied'));
    accept.addEventListener('click',() => decide('granted'));
    settings.addEventListener('click',() => show(region.hidden,true));
    if (!choice) show(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
