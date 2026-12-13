/* Public, simulated CTF credentials. Edit these values to customize the lab.
 * Never put real passwords, API keys or private information in this file.
 * GitHub Pages serves this file publicly. */
window.CTFCredentials = Object.freeze({
  // Each newly revealed hint deducts this percentage of its objective points.
  hintPenaltyPercent: 20,
  rootPassword: 'root',
  recycleBinPassword: 'DaxxyOS{this_is_my_bin}',
  // Add shortcuts here. Use a stable unique id, an HTTPS URL, and an icon file.
  // Put custom SVG/PNG/WebP/ICO files in assets/icons/ and commit them.
  links: Object.freeze([
    { "id": "linkedin", "label": "LinkedIn", "url": "https://www.linkedin.com/in/daxxtropezz", "icon": "./assets/icons/linkedin.svg", "color": "#2269a7" },
    { "id": "portfolio", "label": "Vercel", "url": "https://daxxtropezz.vercel.app", "icon": "./assets/icons/portfolio.svg", "color": "#151a24" },
    { "id": "github", "label": "GitHub", "url": "https://github.com/daxxtropezz", "icon": "./assets/icons/github.svg", "color": "#222c3c" },
    { "id": "credly", "label": "Credly", "url": "https://www.credly.com/users/daxxtropezz/badges", "icon": "./assets/icons/credly.svg", "color": "#29405a" },
    { "id": "behance", "label": "Behance", "url": "https://www.behance.net/daxxtropezz", "icon": "./assets/icons/behance.svg", "color": "#29405a" },
    { "id": "Facebook", "label": "Facebook", "url": "https://www.facebook.com/daxxtropezz", "icon": "./assets/icons/facebook.svg", "color": "#29405a" },
    { "id": "Instagram", "label": "Instagram", "url": "https://www.instagram.com/daxxtropezz", "icon": "./assets/icons/instagram.svg", "color": "#29405a" },
    { "id": "YouTube", "label": "YouTube", "url": "https://www.youtube.com/@daxxtropezz", "icon": "./assets/icons/youtube.svg", "color": "#29405a" },
    { "id": "TryHackMe", "label": "TryHackMe", "url": "https://www.tryhackme.com/p/daxxtropezz", "icon": "./assets/icons/tryhackme.svg", "color": "#29405a" },
    { "id": "HackTheBox", "label": "HackTheBox", "url": "https://app.hackthebox.com/profile/797465", "icon": "./assets/icons/hackthebox.svg", "color": "#29405a" },
    { "id": "Leetcode", "label": "Leetcode", "url": "https://leetcode.com/u/daxxtropezz/", "icon": "./assets/icons/leetcode.svg", "color": "#29405a" },
    { "id": "HackerRank", "label": "HackerRank", "url": "https://www.hackerrank.com/profile/daxxtropezz", "icon": "./assets/icons/hackerrank.svg", "color": "#29405a" }
  ]),
  flags: Object.freeze({
    profile: 'DaxxyOS{profile_trace_discovered}',
    sqli: 'DaxxyOS{unsafe_query_detected}',
    phishing: 'DaxxyOS{phishing_signal_confirmed}',
    auth: 'DaxxyOS{auth_192_0_2_44}',
    integrity: 'DaxxyOS{backup_verified}',
    network: 'DaxxyOS{egress_203_0_113_77}',
    timeline: 'DaxxyOS{isolation_0918}'
  })
});
