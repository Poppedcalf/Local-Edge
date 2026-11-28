/* =========================================================
   LOCAL EDGE - site-config.js
   THE ONE FILE TO EDIT for contact details, form delivery, analytics and prices.
   Pages also contain these values as plain text (so they read correctly
   without JavaScript). After changing a price here, run python3 _build/build.py
   to refresh the static text too - or search the HTML for the old value.
   ========================================================= */
window.LE_CONFIG = {

  /* ---- Contact (WhatsApp links, form hand-off, email links) ---- */
  contact: {
    whatsapp: '263784871124',            // digits only, with country code, no + or spaces
    phoneDisplay: '+263 78 487 1124',
    email: 'atlocaledge@gmail.com'
  },

  /* ---- Form delivery ----
     NOT CONNECTED YET. While this is '', nothing is stored or emailed automatically:
     after validation the visitor gets a ready-written WhatsApp message and email to send.
     To store enquiries: create a free Formspree form (https://formspree.io), paste its
     endpoint here (https://formspree.io/f/xxxxxxxx), then send one test enquiry and
     confirm it arrives before changing any wording on the site. */
  forms: {
    enquiry: ''
  },

  /* ---- Analytics ----
     NOT CONNECTED YET. Cloudflare Web Analytics is free and uses no cookies.
     Cloudflare dashboard > Analytics & Logs > Web Analytics > Add a site, choose the
     JavaScript snippet, and paste only the token value here. Leave '' to load nothing. */
  analytics: {
    cloudflareToken: ''
  },

  /* ---- Website packages: starting prices in USD (approved) ---- */
  prices: {
    starter: 125,
    business: 250,
    hospitality: 350,
    advanced: 600
  },

  /* ---- Monthly care plans in USD (approved) ---- */
  retainers: {
    care: 35,
    growth: 75,
    partner: 150
  },

  /* ---- Website payment structure (percent) ---- */
  payment: { deposit: 60, final: 40 }
};
