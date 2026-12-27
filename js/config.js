// Site settings. This is the only file you need to edit to go live.
window.SITE = {
  // Paste your Firebase web config here to switch on real Google sign-in (see README.md, step 3).
  // While this is null, the site runs as a preview and progress stays in this browser.
  firebase: {
    apiKey: "AIzaSyBo0a1MUSV1TUNnFwucL-RLrKJrjz5MPHo",
    authDomain: "sat-komiljon.firebaseapp.com",
    projectId: "sat-komiljon",
    storageBucket: "sat-komiljon.firebasestorage.app",
    messagingSenderId: "14480262774",
    appId: "1:14480262774:web:7438314af84dc12676c157"
  },
  // firebase: { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." },

  name: "SAT Preparation with Komiljon",
  courseStart: "2027-01-04",   // the first lesson, a Monday; lessons run Monday to Friday
  minutes: 90,                 // length of one lesson
  examDate: "2027-03-06",      // SAT day (College Board)
  registerBy: "2027-02-19",    // last day of regular SAT registration

  // The 45 lessons in order: "start" = diagnostic, a number = topic (once per lesson), "P1" = practice test 1,
  // "ready" = light review. Every date on the site is worked out from this list.
  plan: ["start", 1, 1, 2, 2,        3, 3, 3, 4, 4,        4, 5, 5, 5, "P1",
         6, 6, 7, 7, 7,              8, 8, 8, 9, 9,        9, 10, 10, 11, 11,
         11, 12, 12, 12, "P2",       13, 13, 14, 14, 14,   "P3", "P4", "P5", "P6", "ready"],

  desmosKey: null,             // official Desmos inside the page through its API: your key from desmos.com/my-api
  desmosFrame: false,          // true = the desmos.com calculator page inside the panel. Only after Desmos agrees in writing (partnerships@desmos.com)
  contact: { label: "Telegram @komilmath", url: "https://t.me/komilmath" }                // e.g. { label: "Telegram", url: "https://t.me/yourname" }
};
