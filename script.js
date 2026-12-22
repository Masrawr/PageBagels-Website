/*
 * SMALL WEBSITE INTERACTIONS
 * Edit business text, hours, links, and the no-JS menu fallback in index.html.
 * Manage the interactive menu in admin.html after configuring Supabase.
 * Edit colors, spacing, and fonts in styles.css.
 * This file handles the mobile navigation, menu filters, and unfinished links.
 * Run npm start after building; full ordering requires the server and account setup.
 */

document.documentElement.classList.add('js-enabled');

const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('.site-nav');

function closeNavigation() {
  navToggle.setAttribute('aria-expanded', 'false');
  siteNav.classList.remove('is-open');
  document.body.classList.remove('navigation-open');
  if(window.innerWidth<=900) MenuMotion.disclose(siteNav,false,'navigation');
}

navToggle.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!expanded));
  siteNav.classList.toggle('is-open', !expanded);
  document.body.classList.toggle('navigation-open', !expanded);
  MenuMotion.disclose(siteNav,!expanded,'navigation');
});

siteNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeNavigation);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
    closeNavigation();
    navToggle.focus();
  }
});

let wasMobile=window.innerWidth<=900;
siteNav.hidden=wasMobile;siteNav.inert=wasMobile;
window.addEventListener('resize', () => {
  const mobile=window.innerWidth<=900;
  if(mobile===wasMobile)return;
  wasMobile=mobile;navToggle.setAttribute('aria-expanded','false');siteNav.classList.remove('is-open');
  document.body.classList.remove('navigation-open');
  MenuMotion.disclose(siteNav,!mobile,'navigation');
});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header')&&navToggle.getAttribute('aria-expanded')==='true')closeNavigation();});

// Adding a real URL in index.html enables a delivery link automatically.
const deliveryLinks = document.querySelectorAll('[data-delivery]');
let configuredDeliveryLinks = 0;
deliveryLinks.forEach((link) => {
  const href = link.getAttribute('href').trim();
  if (/^https?:\/\//i.test(href)) {
    link.querySelector('.delivery-status').textContent = 'Order online';
    configuredDeliveryLinks += 1;
  } else {
    link.setAttribute('aria-disabled', 'true');
    link.addEventListener('click', (event) => {
      event.preventDefault();
      document.querySelector('#delivery-note').textContent = `${link.dataset.delivery} ordering is not available yet. Please contact the deli to place an order.`;
    });
  }
});
if (configuredDeliveryLinks > 0) {
  document.querySelector('#delivery-note').textContent = 'Delivery availability, fees, and menu prices may vary by service.';
}

// Keep unfinished phone, email, and map links from opening an empty destination.
document.querySelectorAll('[data-placeholder]').forEach((link) => {
  if (link.getAttribute('href').trim() === '#') {
    link.setAttribute('aria-disabled', 'true');
    link.addEventListener('click', (event) => {
      event.preventDefault();
      document.querySelector('#contact-feedback').textContent = `${link.dataset.placeholder} will be available once the store details are added.`;
    });
  }
});

const currentYear=document.querySelector('#current-year');
if(currentYear)currentYear.textContent = new Date().getFullYear();
