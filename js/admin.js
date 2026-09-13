import { requireAdmin, signOutUser } from './auth.js';
import { supabase } from './supabaseClient.js';

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>'"]/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[c]));
}

document.addEventListener('DOMContentLoaded', async () => {
  const authContext = await requireAdmin();
  if (!authContext) return;

  let rawRequests = [];
  let rawProfiles = [];
  let rawNotes = {};
  let activeTab = 'requests';

  // UI Targets
  const viewRequests = document.getElementById('view-requests');
  const viewCustomers = document.getElementById('view-customers');
  const requestsContainer = document.getElementById('admin-requests-list');
  const customersContainer = document.getElementById('admin-customers-list');
  const tabRequestsBtn = document.getElementById('tab-requests');
  const tabCustomersBtn = document.getElementById('tab-customers');
  const searchInput = document.getElementById('admin-search');
  const statusFilter = document.getElementById('status-filter');
  const serviceFilter = document.getElementById('service-filter');
  const exportBtn = document.getElementById('export-csv-btn');
  const errorBanner = document.getElementById('error-banner');
  const successBanner = document.getElementById('success-banner');
  const logoutBtn = document.querySelector('[data-logout]');

  // Metric Counters
  const countTotal = document.getElementById('count-total');
  const countPending = document.getElementById('count-pending');
  const countProgress = document.getElementById('count-progress');
  const countCompleted = document.getElementById('count-completed');
  const countCustomers = document.getElementById('count-customers');

  if (logoutBtn) logoutBtn.addEventListener('click', () => signOutUser());

  let bannerTimer = null;
  function showBanner(type, message) {
    clearTimeout(bannerTimer);
    if (type === 'error') {
      errorBanner.textContent = message;
      errorBanner.classList.add('visible');
      successBanner.classList.remove('visible');
    } else {
      successBanner.textContent = message;
      successBanner.classList.add('visible');
      errorBanner.classList.remove('visible');
    }
    bannerTimer = setTimeout(() => {
      errorBanner.classList.remove('visible');
      successBanner.classList.remove('visible');
    }, 5000);
  }

  // Tab View Navigation
  tabRequestsBtn.addEventListener('click', () => {
    activeTab = 'requests';
    tabRequestsBtn.classList.add('active');
    tabCustomersBtn.classList.remove('active');
    viewRequests.style.display = 'block';
    viewCustomers.style.display = 'none';
    renderRequests();
  });

  tabCustomersBtn.addEventListener('click', () => {
    activeTab = 'customers';
    tabCustomersBtn.classList.add('active');
    tabRequestsBtn.classList.remove('active');
    viewRequests.style.display = 'none';
    viewCustomers.style.display = 'block';
    renderCustomers();
  });

  // Filter Listeners
  searchInput.addEventListener('input', () => {
    if (activeTab === 'requests') renderRequests();
    else renderCustomers();
  });
  statusFilter.addEventListener('change', renderRequests);
  serviceFilter.addEventListener('change', renderRequests);

  // Parallel Data Query Execution
  async function loadOperationsData() {
    try {
      errorBanner.classList.remove('visible');

      const [requestsRes, profilesRes, notesRes] = await Promise.all([
        supabase.from('service_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('admin_ticket_notes').select('*')
      ]);

      if (requestsRes.error) throw new Error(`Requests: ${requestsRes.error.message}`);
      if (profilesRes.error) throw new Error(`Profiles: ${profilesRes.error.message}`);
      if (notesRes.error) console.warn('Notes fetch note:', notesRes.error.message);

      rawRequests = requestsRes.data || [];
      rawProfiles = profilesRes.data || [];

      rawNotes = {};
      (notesRes.data || []).forEach(item => {
        rawNotes[item.request_id] = item.notes;
      });

      updateMetrics();

      if (activeTab === 'requests') renderRequests();
      else renderCustomers();

    } catch (err) {
      console.error('Desk fetch error:', err);
      showBanner('error', `Data loading failure: ${err.message}. Ensure your user ID is added to public.admin_users.`);
    }
  }

  function updateMetrics() {
    let pending = 0, inProg = 0, completed = 0;
    rawRequests.forEach(r => {
      if (r.status === 'Pending') pending++;
      else if (r.status === 'In Progress') inProg++;
      else if (r.status === 'Completed') completed++;
    });

    if (countTotal) countTotal.textContent = rawRequests.length;
    if (countPending) countPending.textContent = pending;
    if (countProgress) countProgress.textContent = inProg;
    if (countCompleted) countCompleted.textContent = completed;
    if (countCustomers) countCustomers.textContent = rawProfiles.length;
  }

  // Render Service Requests Workspace
  function renderRequests() {
    const term = searchInput.value.toLowerCase().trim();
    const stat = statusFilter.value;
    const srv = serviceFilter.value;

    const filtered = rawRequests.filter(req => {
      const matchSearch = !term ||
        req.name?.toLowerCase().includes(term) ||
        req.company?.toLowerCase().includes(term) ||
        req.user_email?.toLowerCase().includes(term) ||
        req.id?.toLowerCase().includes(term) ||
        req.phone?.toLowerCase().includes(term);

      const matchStatus = stat === 'ALL' || req.status === stat;
      const matchService = srv === 'ALL' || req.service === srv;

      return matchSearch && matchStatus && matchService;
    });

    if (filtered.length === 0) {
      requestsContainer.innerHTML = `
        <div class="empty-state">
          <h2>No matching tickets</h2>
          <p>No records match your active search or filter selection.</p>
        </div>
      `;
      return;
    }

    requestsContainer.innerHTML = filtered.map(req => {
      const dateStr = new Date(req.created_at).toLocaleString();
      const currentNote = rawNotes[req.id] || '';

      let specsHtml = '';
      if (req.details && Object.keys(req.details).length > 0) {
        specsHtml = `
          <div class="spec-grid" style="margin-bottom: 12px;">
            ${Object.entries(req.details).map(([k, v]) => `
              <div><span>${escapeHtml(k)}:</span> <strong>${escapeHtml(v)}</strong></div>
            `).join('')}
          </div>
        `;
      }

      let fileAction = '';
      if (req.file_path) {
        fileAction = `
          <button class="btn-outline admin-dl-btn" data-filepath="${escapeHtml(req.file_path)}" type="button" style="font-size: 13px;">
            View Customer Attachment
          </button>
        `;
      }

      return `
        <article class="admin-request-card" id="admin-card-${req.id}">
          <div class="admin-request-title">
            <div>
              <h2>${escapeHtml(req.service_name)}</h2>
              <p>Client: <strong>${escapeHtml(req.name)}</strong> (${escapeHtml(req.company)}) &bull; <a href="mailto:${escapeHtml(req.user_email)}">${escapeHtml(req.user_email)}</a></p>
              <p style="font-size: 12px; color: #777; margin-top: 4px;">Ticket ID: ${escapeHtml(req.id)} &bull; Submitted: ${dateStr}</p>
            </div>
            <div class="status-control">
              <label for="status-select-${req.id}">Status:</label>
              <select id="status-select-${req.id}" class="status-dropdown" data-id="${req.id}">
                <option value="Pending" ${req.status === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="In Progress" ${req.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                <option value="Completed" ${req.status === 'Completed' ? 'selected' : ''}>Completed</option>
                <option value="Cancelled" ${req.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </div>
          </div>

          <div class="admin-details">
            <div><strong>Direct Contact:</strong> <a href="tel:${escapeHtml(req.phone)}">${escapeHtml(req.phone)}</a></div>
            <div><strong>Site Address:</strong> ${escapeHtml(req.address)}</div>
          </div>

          <p style="margin-bottom: 14px; font-size: 14.5px; line-height: 1.6;">${escapeHtml(req.description)}</p>
          
          ${specsHtml}
          
          <div class="card-actions-row">
            ${fileAction}
          </div>

          <div class="admin-notes-section">
            <div class="admin-notes-header">
              <span>Internal Technical Notes (Admin Only &bull; Confidential):</span>
              <span class="notes-status-indicator" id="note-status-${req.id}">Saved &check;</span>
            </div>
            <textarea class="admin-notes-textarea" id="note-input-${req.id}" placeholder="Record internal diagnostics, components ordered, or engineering updates...">${escapeHtml(currentNote)}</textarea>
            <div class="notes-actions">
              <button class="save-notes-btn" data-id="${req.id}" type="button">Save Notes</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachRequestHandlers();
  }

  function attachRequestHandlers() {
    // Status Change with Optimistic UI & Rollback
    requestsContainer.querySelectorAll('.status-dropdown').forEach(dropdown => {
      dropdown.addEventListener('change', async (e) => {
        const reqId = e.target.getAttribute('data-id');
        const newStatus = e.target.value;
        const targetCard = document.getElementById(`admin-card-${reqId}`);
        const localItem = rawRequests.find(r => r.id === reqId);
        const originalStatus = localItem?.status || 'Pending';

        targetCard?.classList.add('optimistic-updating');
        if (localItem) localItem.status = newStatus;
        updateMetrics();

        try {
          const { error } = await supabase
            .from('service_requests')
            .update({ status: newStatus })
            .eq('id', reqId);

          if (error) throw error;
          showBanner('success', `Ticket status updated to "${newStatus}". Broadcasted to customer.`);
        } catch (err) {
          console.error('Status update failed:', err);
          showBanner('error', `Status update failed: ${err.message}`);
          if (localItem) localItem.status = originalStatus;
          e.target.value = originalStatus;
          updateMetrics();
        } finally {
          targetCard?.classList.remove('optimistic-updating');
        }
      });
    });

    // Save Confidential Notes into admin_ticket_notes
    requestsContainer.querySelectorAll('.save-notes-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const reqId = btn.getAttribute('data-id');
        const textarea = document.getElementById(`note-input-${reqId}`);
        const indicator = document.getElementById(`note-status-${reqId}`);
        const noteValue = textarea.value.trim();

        btn.disabled = true;
        btn.textContent = 'Saving...';

        try {
          const { error } = await supabase
            .from('admin_ticket_notes')
            .upsert({
              request_id: reqId,
              notes: noteValue,
              updated_by: authContext.session.user.id,
              updated_at: new Date().toISOString()
            }, { onConflict: 'request_id' });

          if (error) throw error;

          rawNotes[reqId] = noteValue;

          if (indicator) {
            indicator.style.display = 'inline';
            setTimeout(() => { indicator.style.display = 'none'; }, 3500);
          }
          showBanner('success', 'Internal note persisted securely in operations database.');
        } catch (err) {
          console.error('Notes save error:', err);
          showBanner('error', `Failed to save internal note: ${err.message}`);
        } finally {
          btn.disabled = false;
          btn.textContent = 'Save Notes';
        }
      });
    });

    // Generate Signed Download URLs
    requestsContainer.querySelectorAll('.admin-dl-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const path = btn.getAttribute('data-filepath');
        btn.disabled = true;
        btn.textContent = 'Generating link...';

        const { data, error } = await supabase.storage
          .from('request-attachments')
          .createSignedUrl(path, 120);

        if (!error && data?.signedUrl) {
          window.open(data.signedUrl, '_blank');
        } else {
          showBanner('error', `Attachment error: ${error?.message || 'Access denied'}`);
        }
        btn.disabled = false;
        btn.textContent = 'View Customer Attachment';
      });
    });
  }

  // Render Client Directory
  function renderCustomers() {
    const term = searchInput.value.toLowerCase().trim();

    const filtered = rawProfiles.filter(p => {
      return !term ||
        p.name?.toLowerCase().includes(term) ||
        p.company?.toLowerCase().includes(term) ||
        p.phone?.toLowerCase().includes(term) ||
        p.id?.toLowerCase().includes(term);
    });

    if (filtered.length === 0) {
      customersContainer.innerHTML = `
        <div class="empty-state">
          <h2>No matching client accounts</h2>
          <p>No registered user records match your search filter.</p>
        </div>
      `;
      return;
    }

    customersContainer.innerHTML = filtered.map(profile => {
      const tickets = rawRequests.filter(r => r.user_id === profile.id);
      const ticketsCount = tickets.length;
      const joinedDate = new Date(profile.created_at).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric'
      });

      return `
        <article class="customer-card">
          <div>
            <div class="customer-header">
              <div>
                <h3>${escapeHtml(profile.name || 'Unnamed Account')}</h3>
                <p style="color: var(--primary); font-size: 13.5px; font-weight: 500;">
                  ${escapeHtml(profile.company || 'Direct Firm')}
                </p>
              </div>
              <span class="role-badge role-${profile.role === 'admin' ? 'admin' : 'customer'}">
                ${escapeHtml(profile.role)}
              </span>
            </div>
            <div class="customer-body">
              <p><strong>Direct Phone:</strong> <a href="tel:${escapeHtml(profile.phone)}">${escapeHtml(profile.phone || 'N/A')}</a></p>
              <p><strong>User ID:</strong> <code style="font-size: 11px; word-break: break-all;">${escapeHtml(profile.id)}</code></p>
            </div>
          </div>
          <div class="customer-footer">
            <span style="color: #777;">Registered: ${joinedDate}</span>
            <div style="display: flex; gap: 8px; align-items: center;">
              <span class="ticket-badge">${ticketsCount} Ticket${ticketsCount === 1 ? '' : 's'}</span>
              <button class="filter-client-btn" data-search="${escapeHtml(profile.name || profile.id)}" type="button">
                Filter Tickets
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    customersContainer.querySelectorAll('.filter-client-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const query = btn.getAttribute('data-search');
        searchInput.value = query;
        tabRequestsBtn.click();
      });
    });
  }

  // Export Table to CSV
  exportBtn.addEventListener('click', () => {
    if (rawRequests.length === 0) {
      alert('No ticket records available to export.');
      return;
    }

    const headers = [
      'Ticket ID', 'Status', 'Category', 'Client Name', 'Company', 
      'Phone', 'Email', 'Site Address', 'Description', 'Confidential Notes', 'Submitted At'
    ];

    const rows = rawRequests.map(r => [
      `"${r.id}"`,
      `"${r.status}"`,
      `"${r.service_name}"`,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${(r.company || '').replace(/"/g, '""')}"`,
      `"${r.phone}"`,
      `"${r.user_email}"`,
      `"${(r.address || '').replace(/"/g, '""')}"`,
      `"${(r.description || '').replace(/"/g, '""')}"`,
      `"${(rawNotes[r.id] || '').replace(/"/g, '""')}"`,
      `"${new Date(r.created_at).toISOString()}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `kiran_tech_operations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // Initial Load
  await loadOperationsData();

  // Multi-table Realtime listeners
  supabase
    .channel('admin-operations-stream')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, () => {
      loadOperationsData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
      loadOperationsData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_ticket_notes' }, () => {
      loadOperationsData();
    })
    .subscribe();
});