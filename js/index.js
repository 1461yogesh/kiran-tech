import { supabase } from './supabaseClient.js';
import { signOutUser } from './auth.js';

document.addEventListener('DOMContentLoaded', async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const navContainer = document.querySelector('nav');
  const heroCta = document.querySelector('.hero .request-btn');
  const contactCta = document.querySelector('.contact .request-btn');
  const serviceCards = document.querySelectorAll('.service-card');

  if (session) {
    const loginLink = navContainer.querySelector('.login-btn');
    if (loginLink) {
      loginLink.textContent = 'Dashboard';
      loginLink.href = './dashboard/';
      loginLink.classList.remove('login-btn');
      loginLink.classList.add('btn-primary');
    }

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'logout-btn';
    logoutBtn.textContent = 'Logout';
    logoutBtn.type = 'button';
    logoutBtn.style.marginLeft = '10px';
    logoutBtn.addEventListener('click', async () => {
      await signOutUser();
    });
    navContainer.appendChild(logoutBtn);

    if (heroCta) heroCta.href = './request/';
    if (contactCta) contactCta.href = './request/';

    const serviceTypes = ['plc', 'robot', 'mechanical', 'components'];
    serviceCards.forEach((card, index) => {
      const type = serviceTypes[index] || 'plc';
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => {
        window.location.href = `./request/?service=${type}`;
      });
    });
  } else {
    if (heroCta) heroCta.href = './login/?redirect=../request/';
    if (contactCta) contactCta.href = './login/?redirect=../request/';

    const serviceTypes = ['plc', 'robot', 'mechanical', 'components'];
    serviceCards.forEach((card, index) => {
      const type = serviceTypes[index] || 'plc';
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => {
        window.location.href = `./login/?redirect=../request/?service=${type}`;
      });
    });
  }
});