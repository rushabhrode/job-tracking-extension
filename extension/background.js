// Set badge background color
chrome.action.setBadgeBackgroundColor({ color: '#6366f1' });

// Function to update the badge count
function updateBadgeCount() {
  chrome.storage.local.get('applications', (data) => {
    const applications = data.applications || [];
    
    // Count active jobs (exclude Rejected and Ghosted)
    const activeJobs = applications.filter(app => 
      app.status !== 'Rejected' && app.status !== 'Ghosted'
    );
    
    const count = activeJobs.length;
    
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  });
}

// Initial update
updateBadgeCount();

// Listen for storage changes to update badge immediately
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.applications) {
    updateBadgeCount();
  }
});
