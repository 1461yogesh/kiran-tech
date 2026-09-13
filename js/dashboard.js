import { requireAuth, getCurrentUserProfile, signOutUser } from './auth.js';
import { supabase } from './supabaseClient.js';

document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  const profile = await getCurrentUserProfile();
  const welcomeEl = document.getElementById('welcomeMessage');
  const summaryEl = document.getElementById('requestSummary');
  const adminLink = document.querySelector('[data-admin-link]');
  const logoutBtn = document.getElementById('logout-btn');

  if (profile?.role === 'admin' && adminLink) {
    adminLink.hidden = false;
  }

  if (welcomeEl) {
    const displayName = profile?.name || session.user.email.split('@')[0];
    welcomeEl.textContent = `Welcome, ${displayName}`;
  }

  try {
    const { count, error } = await supabase
      .from('service_requests')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', session.user.id);

    if (!error && summaryEl) {
      summaryEl.textContent = count > 0
        ? `You have submitted ${count} active service request${count === 1 ? '' : 's'}.`
        : 'You have not submitted any service requests yet.';
    }
  } catch (err) {
    console.error('Request count query failed:', err);
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      logoutBtn.textContent = 'Logging out...';
      await signOutUser();
    });
  }
});