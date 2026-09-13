import { requireAuth, getCurrentUserProfile, signOutUser } from './auth.js';
import { supabase } from './supabaseClient.js';

const serviceTemplates = {
  plc: `
    <div class="form-group">
      <label for="brand">PLC Brand</label>
      <select id="brand" name="brand" required>
        <option value="">Select brand</option>
        <option>Siemens</option>
        <option>Allen Bradley</option>
        <option>Mitsubishi</option>
        <option>Omron</option>
        <option>Schneider</option>
        <option>Other</option>
      </select>
    </div>
    <div class="form-group">
      <label for="model">PLC Model</label>
      <input id="model" name="model" type="text" placeholder="e.g., S7-1200 / ControlLogix" required>
    </div>
    <div class="form-group">
      <label for="software">Engineering Software</label>
      <input id="software" name="software" type="text" placeholder="e.g., TIA Portal V18 / Studio 5000">
    </div>
    <div class="form-group">
      <label for="workType">Scope of Work</label>
      <select id="workType" name="workType" required>
        <option value="">Select work type</option>
        <option>New Programming</option>
        <option>Program Modification</option>
        <option>Troubleshooting</option>
        <option>Commissioning</option>
      </select>
    </div>
  `,
  robot: `
    <div class="form-group">
      <label for="brand">Robot Brand</label>
      <select id="brand" name="brand" required>
        <option value="">Select brand</option>
        <option>ABB</option>
        <option>Fanuc</option>
        <option>KUKA</option>
        <option>Yaskawa</option>
        <option>Other</option>
      </select>
    </div>
    <div class="form-group">
      <label for="model">Robot Model</label>
      <input id="model" name="model" type="text" placeholder="e.g., IRB 6700 / KR CYBERTECH" required>
    </div>
    <div class="form-group">
      <label for="controller">Controller Model</label>
      <input id="controller" name="controller" type="text" placeholder="e.g., IRC5 / KRC4">
    </div>
    <div class="form-group">
      <label for="workType">Required Work</label>
      <select id="workType" name="workType" required>
        <option value="">Select work type</option>
        <option>New Programming</option>
        <option>Program Modification</option>
        <option>Troubleshooting</option>
        <option>Commissioning</option>
      </select>
    </div>
  `,
  mechanical: `
    <div class="form-group">
      <label for="workType">Type of Mechanical Work</label>
      <select id="workType" name="workType" required>
        <option value="">Select work type</option>
        <option>Fabrication</option>
        <option>Machine Design</option>
        <option>Installation</option>
        <option>Modification</option>
        <option>Maintenance</option>
      </select>
    </div>
    <div class="form-group">
      <label for="material">Specified Material</label>
      <input id="material" name="material" type="text" placeholder="e.g., Mild Steel, SS304, Aluminum">
    </div>
    <div class="form-group">
      <label for="drawing">CAD / Drawing Available?</label>
      <select id="drawing" name="drawing" required>
        <option value="">Select option</option>
        <option>Yes</option>
        <option>No</option>
      </select>
    </div>
    <div class="form-group">
      <label for="quantity">Quantity</label>
      <input id="quantity" name="quantity" type="number" min="1" placeholder="Enter quantity" required>
    </div>
  `,
  components: `
    <div class="form-group">
      <label for="component">Component Name</label>
      <input id="component" name="component" type="text" placeholder="e.g., Optical Sensor, VFD, Contactor" required>
    </div>
    <div class="form-group">
      <label for="manufacturer">Manufacturer Preference</label>
      <input id="manufacturer" name="manufacturer" type="text" placeholder="e.g., Siemens / Schneider">
    </div>
    <div class="form-group">
      <label for="partNumber">Exact Part Number</label>
      <input id="partNumber" name="partNumber" type="text" placeholder="e.g., 6ES7214-1AG40-0XB0">
    </div>
    <div class="form-group">
      <label for="quantity">Quantity Required</label>
      <input id="quantity" name="quantity" type="number" min="1" placeholder="Enter quantity" required>
    </div>
    <div class="form-group">
      <label for="requiredDate">Required Delivery Date</label>
      <input id="requiredDate" name="requiredDate" type="date">
    </div>
  `
};

const serviceDisplayNames = {
  plc: 'PLC Programming',
  robot: 'Robot Programming',
  mechanical: 'Mechanical Work',
  components: 'Automation Components'
};

document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  const profile = await getCurrentUserProfile();
  const form = document.getElementById('requestForm');
  const serviceSelect = document.getElementById('service');
  const dynamicContainer = document.getElementById('service-fields');
  const submitBtn = form.querySelector('button[type="submit"]');
  const errorBox = document.getElementById('error-message');
  const successBox = document.getElementById('success-message');
  const adminLink = document.querySelector('[data-admin-link]');
  const logoutBtn = document.querySelector('[data-logout]');

  if (profile?.role === 'admin' && adminLink) adminLink.hidden = false;
  if (logoutBtn) logoutBtn.addEventListener('click', () => signOutUser());

  if (profile) {
    if (form.elements.name && profile.name) form.elements.name.value = profile.name;
    if (form.elements.company && profile.company) form.elements.company.value = profile.company;
    if (form.elements.phone && profile.phone) form.elements.phone.value = profile.phone;
  }

  const renderFields = () => {
    dynamicContainer.innerHTML = serviceTemplates[serviceSelect.value] || '';
  };

  serviceSelect.addEventListener('change', renderFields);

  const urlParams = new URLSearchParams(window.location.search);
  const requestedService = urlParams.get('service');
  if (requestedService && serviceTemplates[requestedService]) {
    serviceSelect.value = requestedService;
    renderFields();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorBox) errorBox.classList.remove('visible');
    if (successBox) successBox.innerHTML = '';

    if (!form.reportValidity()) return;

    submitBtn.disabled = true;
    submitBtn.classList.add('loading');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Submitting Request...';

    try {
      const formData = new FormData(form);
      const rawEntries = Object.fromEntries(formData);
      const file = formData.get('file');

      let uploadedFilePath = null;
      if (file && file.size > 0) {
        const fileExt = file.name.split('.').pop();
        const cleanFileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
        const storagePath = `${session.user.id}/${cleanFileName}`;

        const { error: uploadError } = await supabase.storage
          .from('request-attachments')
          .upload(storagePath, file, { cacheControl: '3600', upsert: false });

        if (uploadError) throw new Error(`Attachment upload error: ${uploadError.message}`);
        uploadedFilePath = storagePath;
      }

      const universalKeys = ['name', 'company', 'phone', 'address', 'service', 'description', 'file'];
      const details = {};
      for (const [k, v] of formData.entries()) {
        if (!universalKeys.includes(k) && v !== '') {
          details[k] = v;
        }
      }

      const payload = {
        user_id: session.user.id,
        user_email: session.user.email,
        name: rawEntries.name.trim(),
        company: rawEntries.company.trim(),
        phone: rawEntries.phone.trim(),
        address: rawEntries.address.trim(),
        service: rawEntries.service,
        service_name: serviceDisplayNames[rawEntries.service] || rawEntries.service,
        description: rawEntries.description.trim(),
        details: details,
        file_path: uploadedFilePath,
        status: 'Pending'
      };

      const { error: insertError } = await supabase
        .from('service_requests')
        .insert([payload]);

      if (insertError) throw insertError;

      form.reset();
      dynamicContainer.innerHTML = '';
      successBox.innerHTML = `
        <div class="success-box">
          <h3>Request Submitted Successfully!</h3>
          <p>Your ticket is logged with reference state <strong>Pending</strong>.</p>
          <a class="dashboard-btn" href="../requests/">View All Requests</a>
        </div>
      `;
    } catch (err) {
      console.error('Submission failed:', err);
      if (errorBox) {
        errorBox.textContent = err.message || 'Unable to submit service ticket.';
        errorBox.classList.add('visible');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('loading');
      submitBtn.textContent = originalText;
    }
  });
});