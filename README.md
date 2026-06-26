# Job Application Tracker & Pipeline Manager

A powerful, minimal Chrome Extension that helps you manage your entire job search pipeline directly from your browser—from discovering a job to receiving an offer.

## 🚀 Features

- **One-Click Saving**: Found a job you like? Click the extension, and it auto-extracts the job title, company, location, and URL.
- **Smart Extraction**: Auto-detects job details from major boards including LinkedIn, Greenhouse, Lever, Indeed, and Workday.
- **Quick Status Updates**: Revisiting a job you already saved? The extension instantly recognizes it and lets you update your pipeline status with a single tap.
- **Pipeline Dashboard**: View all your saved jobs in one centralized, searchable dashboard. Filter by status (Wishlist, Applied, Interviewing, Offer, etc.).
- **100% Private & Local**: No accounts, no cloud sync, no tracking. All your data is stored securely in your browser's local storage.
- **CSV Export**: Easily export your entire job pipeline to a `.csv` file at any time to view in Excel or Google Sheets.

## 📦 Installation

### Option 1: Install from Chrome Web Store (Coming Soon)
*Once published, a link to the Chrome Web Store will be provided here.*

### Option 2: Install Manually (Developer Mode)
1. Clone or download this repository to your computer.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle in the top right corner.
4. Click the **Load unpacked** button in the top left.
5. Select the `extension` folder from the downloaded repository.
6. The extension is now installed! Click the puzzle piece 🧩 icon in Chrome to pin it to your toolbar for easy access.

## 🛠️ Usage

1. **Saving a Job**: Navigate to any job posting. Click the extension icon. The job details will be pre-filled. Select a status and click "Save Job".
2. **Updating a Job**: If you return to the URL of a job you've already saved, clicking the extension will open the Quick Update view. Simply tap your new status (e.g., from "Wishlist" to "Applied").
3. **Managing your Pipeline**: Click "View My Pipeline" to see all your saved roles. You can use inline dropdowns to update statuses, search for specific companies, or edit full details.
4. **Exporting**: In the Pipeline view, click the "Export CSV" button at the bottom to download a full record of your job search.

## 🔒 Privacy Policy

The Job Application Tracker & Pipeline Manager is built with privacy as a core principle. 
- **No data collection:** We do not collect, transmit, or share any of your personal data or job search information.
- **Local Storage:** All job applications, statuses, and notes you save are stored purely locally on your own machine using Chrome's `chrome.storage.local` API.
- **No Third Parties:** There are no backend servers, analytics trackers, or third-party databases attached to this extension.

Because all data remains on your device, uninstalling the extension will permanently delete your job tracking history. Be sure to use the **Export CSV** feature to back up your pipeline!

## 🤝 Contributing

Contributions are welcome! If you notice that a specific job board is not scraping correctly (as layouts frequently change), feel free to open a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/NewJobBoardScraper`)
3. Commit your changes (`git commit -m 'Add scraper for NewJobBoard'`)
4. Push to the branch (`git push origin feature/NewJobBoardScraper`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
