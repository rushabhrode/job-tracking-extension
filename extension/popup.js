// Utility: Generate UUID
function generateUUID() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// Utility: Get current date in YYYY-MM-DD format
function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

// Global State
let applications = [];
let currentTabUrl = '';
let currentJobMatch = null;
let scrapedData = null;

// DOM Elements
const view1 = document.getElementById('view1');
const view1b = document.getElementById('view1b');
const view2 = document.getElementById('view2');
const view3 = document.getElementById('view3');
const toast = document.getElementById('toast');

// Initialize Popup
document.addEventListener('DOMContentLoaded', async () => {
  // Load data from storage
  const data = await chrome.storage.local.get('applications');
  applications = data.applications || [];

  // Check storage size warning
  chrome.storage.local.getBytesInUse(null, (bytes) => {
    if (bytes > 4000000) { // ~4MB
      console.warn("Storage is nearing the 5MB limit.");
      // Could show a banner here
    }
  });

  // Get current tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url) {
    currentTabUrl = tab.url;
  }

  // Check if current URL is already saved
  currentJobMatch = applications.find(app => app.url && currentTabUrl && app.url === currentTabUrl);

  if (currentJobMatch) {
    // Show View 1B
    showView1B(currentJobMatch);
  } else {
    // Show View 1, try to get scraped data
    showView(view1);
    
    if (tab && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://') && !tab.url.startsWith('about:')) {
      // Ask content script for data
      chrome.tabs.sendMessage(tab.id, { action: "getJobDetails" }, (response) => {
        if (chrome.runtime.lastError) {
          console.log("Content script not found or error:", chrome.runtime.lastError.message);
          document.getElementById('v1-info').classList.remove('hidden');
          prefillView1({});
        } else if (response) {
          scrapedData = response;
          prefillView1(scrapedData);
          checkForDuplicates(scrapedData);
        } else {
          document.getElementById('v1-info').classList.remove('hidden');
          prefillView1({});
        }
      });
    } else {
      document.getElementById('v1-notjob').classList.remove('hidden');
      prefillView1({});
    }
  }

  setupEventListeners();
});

// Setup All Event Listeners
function setupEventListeners() {
  // Navigation
  document.getElementById('v1-btn-pipeline').addEventListener('click', () => showView2());
  document.getElementById('v1b-btn-pipeline').addEventListener('click', () => showView2());
  document.getElementById('v2-btn-back').addEventListener('click', () => {
    if (currentJobMatch) showView1B(currentJobMatch);
    else showView(view1);
  });
  document.getElementById('v3-btn-cancel').addEventListener('click', () => showView2());

  // View 1 Save
  document.getElementById('v1-form').addEventListener('submit', (e) => {
    e.preventDefault();
    saveNewJob();
  });

  // View 1B Quick Actions
  document.querySelectorAll('#view1b .btn-status').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const newStatus = e.target.dataset.status;
      updateJobStatus(currentJobMatch.id, newStatus);
      showView1B(currentJobMatch); // refresh UI
    });
  });
  document.getElementById('v1b-btn-edit').addEventListener('click', () => {
    showView3(currentJobMatch);
  });

  // View 2 Filters & Actions
  document.getElementById('v2-search').addEventListener('input', renderPipeline);
  document.getElementById('v2-filter-status').addEventListener('change', renderPipeline);
  document.getElementById('v2-btn-export').addEventListener('click', exportCSV);

  // View 3 Update
  document.getElementById('v3-form').addEventListener('submit', (e) => {
    e.preventDefault();
    updateJobDetails();
  });
}

// View Management
function showView(viewToShow) {
  [view1, view1b, view2, view3].forEach(v => v.classList.add('hidden'));
  viewToShow.classList.remove('hidden');
}

function showView1B(job) {
  showView(view1b);
  document.getElementById('v1b-date-display').textContent = job.dateSaved;
  document.getElementById('v1b-company-role').textContent = `${job.company} — ${job.role}`;
  
  const statusBadge = document.getElementById('v1b-current-status');
  statusBadge.textContent = job.status;
  statusBadge.className = `status-badge status-${job.status}`;

  document.querySelectorAll('#view1b .btn-status').forEach(btn => {
    if (btn.dataset.status === job.status) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function showView2() {
  showView(view2);
  renderPipeline();
}

function showView3(job) {
  showView(view3);
  document.getElementById('v3-id').value = job.id;
  document.getElementById('v3-title').value = job.role || '';
  document.getElementById('v3-company').value = job.company || '';
  document.getElementById('v3-location').value = job.location || '';
  document.getElementById('v3-type').value = job.type || 'Full-time';
  document.getElementById('v3-salary').value = job.salary || '';
  document.getElementById('v3-status').value = job.status || 'Wishlist';
  document.getElementById('v3-date').value = job.dateSaved || '';
  document.getElementById('v3-url').value = job.url || '';
  document.getElementById('v3-notes').value = job.notes || '';
  document.getElementById('v3-last-updated').textContent = job.lastUpdated || job.dateSaved;
}

function prefillView1(data) {
  document.getElementById('v1-title').value = data.role || '';
  document.getElementById('v1-company').value = data.company || '';
  document.getElementById('v1-location').value = data.location || '';
  document.getElementById('v1-type').value = data.type || 'Full-time';
  document.getElementById('v1-salary').value = data.salary || '';
  document.getElementById('v1-status').value = 'Wishlist';
  document.getElementById('v1-date').value = data.dateSaved || getTodayStr();
  document.getElementById('v1-url').value = data.url || currentTabUrl || '';
}

function checkForDuplicates(data) {
  if (!data.company || !data.role) return;
  const isDuplicate = applications.some(app => 
    app.company.toLowerCase() === data.company.toLowerCase() && 
    app.role.toLowerCase() === data.role.toLowerCase()
  );
  if (isDuplicate) {
    document.getElementById('v1-warning').classList.remove('hidden');
  }
}

// Data Operations
async function saveToStorage() {
  await chrome.storage.local.set({ applications });
}

async function saveNewJob() {
  const newJob = {
    id: generateUUID(),
    role: document.getElementById('v1-title').value,
    company: document.getElementById('v1-company').value,
    location: document.getElementById('v1-location').value,
    type: document.getElementById('v1-type').value,
    salary: document.getElementById('v1-salary').value,
    status: document.getElementById('v1-status').value,
    dateSaved: document.getElementById('v1-date').value,
    lastUpdated: getTodayStr(),
    url: document.getElementById('v1-url').value,
    notes: document.getElementById('v1-notes').value
  };

  applications.push(newJob);
  await saveToStorage();
  
  showToast('Job saved successfully!');
  
  // Set as current match so View1B shows if we go back
  currentJobMatch = newJob;
  
  // Go to pipeline
  setTimeout(() => showView2(), 600);
}

async function updateJobStatus(id, newStatus) {
  const job = applications.find(a => a.id === id);
  if (job) {
    job.status = newStatus;
    job.lastUpdated = getTodayStr();
    await saveToStorage();
    showToast(`Status updated to ${newStatus}`);
  }
}

async function updateJobDetails() {
  const id = document.getElementById('v3-id').value;
  const jobIndex = applications.findIndex(a => a.id === id);
  if (jobIndex > -1) {
    applications[jobIndex] = {
      ...applications[jobIndex],
      role: document.getElementById('v3-title').value,
      company: document.getElementById('v3-company').value,
      location: document.getElementById('v3-location').value,
      type: document.getElementById('v3-type').value,
      salary: document.getElementById('v3-salary').value,
      status: document.getElementById('v3-status').value,
      url: document.getElementById('v3-url').value,
      notes: document.getElementById('v3-notes').value,
      lastUpdated: getTodayStr()
    };
    
    // Update currentJobMatch if it's the one we're editing
    if (currentJobMatch && currentJobMatch.id === id) {
      currentJobMatch = applications[jobIndex];
    }
    
    await saveToStorage();
    showToast('Job updated successfully!');
    showView2();
  }
}

async function deleteJob(id) {
  if (confirm("Are you sure you want to delete this job?")) {
    applications = applications.filter(a => a.id !== id);
    if (currentJobMatch && currentJobMatch.id === id) {
      currentJobMatch = null;
    }
    await saveToStorage();
    renderPipeline();
  }
}

// Pipeline Rendering
function renderPipeline() {
  const searchQuery = document.getElementById('v2-search').value.toLowerCase();
  const statusFilter = document.getElementById('v2-filter-status').value;
  
  const filteredApps = applications.filter(app => {
    const matchesSearch = (app.company || '').toLowerCase().includes(searchQuery) || 
                          (app.role || '').toLowerCase().includes(searchQuery);
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Update summary counts based on ALL applications (not just filtered)
  document.getElementById('v2-count-total').textContent = applications.length;
  document.getElementById('v2-count-applied').textContent = applications.filter(a => a.status === 'Applied').length;
  document.getElementById('v2-count-interviewing').textContent = applications.filter(a => a.status === 'Interviewing').length;
  document.getElementById('v2-count-offers').textContent = applications.filter(a => a.status === 'Offer').length;

  const listEl = document.getElementById('v2-job-list');
  const emptyState = document.getElementById('v2-empty-state');
  
  listEl.innerHTML = '';
  
  if (filteredApps.length === 0) {
    listEl.classList.add('hidden');
    emptyState.classList.remove('hidden');
    if (applications.length > 0) {
      emptyState.textContent = "No jobs match your filters.";
    } else {
      emptyState.textContent = "No jobs saved yet. Browse a job posting and click the extension to get started.";
    }
    return;
  }
  
  listEl.classList.remove('hidden');
  emptyState.classList.add('hidden');

  // Sort by date saved (newest first)
  filteredApps.sort((a, b) => new Date(b.dateSaved) - new Date(a.dateSaved));

  filteredApps.forEach(app => {
    const card = document.createElement('div');
    card.className = 'job-card';
    
    card.innerHTML = `
      <div class="job-card-header">
        <div class="job-card-title">${app.company} — ${app.role}</div>
      </div>
      <div class="job-card-date">Saved ${app.dateSaved}</div>
      <div class="job-card-actions">
        <select class="inline-status-select status-${app.status}" data-id="${app.id}">
          <option value="Wishlist" ${app.status === 'Wishlist' ? 'selected' : ''}>Wishlist</option>
          <option value="Applied" ${app.status === 'Applied' ? 'selected' : ''}>Applied</option>
          <option value="Interviewing" ${app.status === 'Interviewing' ? 'selected' : ''}>Interviewing</option>
          <option value="Offer" ${app.status === 'Offer' ? 'selected' : ''}>Offer</option>
          <option value="Rejected" ${app.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
          <option value="Ghosted" ${app.status === 'Ghosted' ? 'selected' : ''}>Ghosted</option>
        </select>
        <div class="card-btns">
          <button class="btn-icon edit-btn" data-id="${app.id}" title="Edit">✎ Edit</button>
          <button class="btn-icon delete delete-btn" data-id="${app.id}" title="Delete">🗑</button>
        </div>
      </div>
    `;
    listEl.appendChild(card);
  });

  // Attach events to dynamic elements
  listEl.querySelectorAll('.inline-status-select').forEach(select => {
    select.addEventListener('change', async (e) => {
      const id = e.target.dataset.id;
      const newStatus = e.target.value;
      await updateJobStatus(id, newStatus);
      renderPipeline(); // re-render to update colors/filters
    });
  });

  listEl.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      const job = applications.find(a => a.id === id);
      if (job) showView3(job);
    });
  });

  listEl.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      deleteJob(e.target.dataset.id);
    });
  });
}

// Toast
let toastTimeout;
function showToast(message) {
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2000);
}

// CSV Export
function exportCSV() {
  if (applications.length === 0) {
    showToast("No jobs to export");
    return;
  }

  const headers = ['ID', 'Company', 'Role', 'Location', 'Type', 'Salary', 'URL', 'Status', 'Date Saved', 'Last Updated', 'Notes'];
  
  const csvRows = [];
  csvRows.push(headers.join(','));

  applications.forEach(app => {
    const row = [
      app.id,
      escapeCSV(app.company),
      escapeCSV(app.role),
      escapeCSV(app.location),
      escapeCSV(app.type),
      escapeCSV(app.salary),
      app.url,
      app.status,
      app.dateSaved,
      app.lastUpdated,
      escapeCSV(app.notes)
    ];
    csvRows.push(row.join(','));
  });

  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const dateStr = getTodayStr();
  const filename = `job-pipeline-${dateStr}.csv`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

function escapeCSV(str) {
  if (!str) return '';
  str = str.toString();
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
