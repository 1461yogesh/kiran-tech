import { requireAuth, getCurrentUserProfile, signOutUser } from './auth.js';
import { supabase } from './supabaseClient.js';

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>'"]/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[c]));
}

function getStatusBadge(status) {
  const norm = (status || 'Pending').toLowerCase().replace(/\s+/g, '-');
  return `<span class="status status-${norm}">${escapeHtml(status)}</span>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  const profile = await getCurrentUserProfile();
  const listContainer = document.getElementById('requests-list');
  const adminLink = document.querySelector('[data-admin-link]');
  const logoutBtn = document.querySelector('[data-logout]');

  if (profile?.role === 'admin' && adminLink) {
    adminLink.hidden = false;
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      await signOutUser();
    });
  }

  async function loadRequests() {
    try {
      const { data: requests, error } = await supabase
        .from('service_requests')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!requests || requests.length === 0) {
        listContainer.innerHTML = `
          <div class="empty-state">
            <h2>No Service Requests Found</h2>
            <p>You haven't submitted any service tickets yet.</p>
            <a href="../request/" class="dashboard-btn" style="margin-top: 15px;">Create Request</a>
          </div>
        `;
        return;
      }

      listContainer.innerHTML = requests.map(req => {
        const dateStr = new Date(req.created_at).toLocaleDateString(undefined, {
          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        let specsHtml = '';
        if (req.details && Object.keys(req.details).length > 0) {
          specsHtml = `
            <div class="spec-grid">
              ${Object.entries(req.details).map(([k, v]) => `
                <div><span>${escapeHtml(k)}:</span> <strong>${escapeHtml(v)}</strong></div>
              `).join('')}
            </div>
          `;
        }

        let downloadLink = '';
        if (req.file_path) {
          downloadLink = `
            <div style="grid-column: 1 / -1; margin-top: 5px;">
              <button type="button" class="btn-outline download-btn" data-filepath="${escapeHtml(req.file_path)}">
                Download Attached Document
              </button>
            </div>
          `;
        }

        return `
          <article class="request-card" id="req-${req.id}">
            <div>
              <h2>${escapeHtml(req.service_name)}</h2>
              <div class="request-id">Ticket ID: ${escapeHtml(req.id)}</div>
            </div>
            ${getStatusBadge(req.status)}
            <p>${escapeHtml(req.description)}</p>
            ${specsHtml}
            <dl>
              <div><dt>Site Address</dt><dd>${escapeHtml(req.address)}</dd></div>
              <div><dt>Submitted On</dt><dd>${dateStr}</dd></div>
            </dl>
            ${downloadLink}
          </article>
        `;
      }).join('');

      attachDownloadHandlers();

    } catch (err) {
      console.error('Failed to query requests:', err);
      listContainer.innerHTML = `<div class="alert alert-error visible">Error loading tickets: ${escapeHtml(err.message)}</div>`;
    }
  }

  function attachDownloadHandlers() {
    document.querySelectorAll('.download-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const path = btn.getAttribute('data-filepath');
        btn.disabled = true;
        btn.textContent = 'Generating link...';

        try {
          const { data, error: signErr } = await supabase.storage
            .from('request-attachments')
            .createSignedUrl(path, 120);

          if (signErr || !data?.signedUrl) {
            throw signErr || new Error('Could not create signed download URL.');
          }

          window.open(data.signedUrl, '_blank');
        } catch (err) {
          alert('Unable to load file: ' + (err.message || 'Access error'));
        } finally {
          btn.disabled = false;
          btn.textContent = 'Download Attached Document';
        }
      });
    });
  }

  await loadRequests();

  // Targeted Realtime Listener: updates status badges in place without re-rendering the whole view
  supabase
    .channel(`client-requests-${session.user.id}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'service_requests',
      filter: `user_id=eq.${session.user.id}`
    }, (payload) => {
      const updatedReq = payload.new;
      const card = document.getElementById(`req-${updatedReq.id}`);

      if (card) {
        const badge = card.querySelector('.status');
        if (badge) {
          const norm = (updatedReq.status || 'Pending').toLowerCase().replace(/\s+/g, '-');
          badge.className = `status status-${norm}`;
          badge.textContent = updatedReq.status;

          // Visual highlight animation indicating live status synchronization
          badge.style.transition = 'transform 0.25s ease, box-shadow 0.25s ease';
          badge.style.transform = 'scale(1.15)';
          badge.style.boxShadow = '0 0 10px rgba(22, 119, 255, 0.4)';
          setTimeout(() => {
            badge.style.transform = 'scale(1)';
            badge.style.boxShadow = 'none';
          }, 350);
        }
      } else {
        loadRequests();
      }
    })
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'service_requests',
      filter: `user_id=eq.${session.user.id}`
    }, () => {
      loadRequests();
    })
    .on('postgres_changes', {
      event: 'DELETE',
      schema: 'public',
      table: 'service_requests',
      filter: `user_id=eq.${session.user.id}`
    }, () => {
      loadRequests();
    })
    .subscribe();
});