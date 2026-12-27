# SAT Preparation with Komiljon

The course website: landing page, student area and teacher page. It is plain HTML, CSS and JavaScript with no build step.

## Turning on Google sign-in (Firebase)

Google sign-in only works on a web address you own, so the site must be hosted outside claude.ai (for example on GitHub Pages or Firebase Hosting).

1. **Create the project.** Go to https://console.firebase.google.com, click *Create a project*, give it a name (for example `sat-komiljon`), turn Google Analytics off and create it.
2. **Turn on Google sign-in.** *Build → Authentication → Get started → Sign-in method → Google → Enable*. Pick your support email and save.
3. **Create the database.** *Build → Firestore Database → Create database*. Choose a location near Uzbekistan (for example `europe-west`), start in **production mode**, then create.
4. **Set the rules.** Open `firestore.rules`, replace `TEACHER_EMAIL` with the Google account the teacher signs in with, and paste the whole file into *Firestore Database → Rules*. Click *Publish*.
5. **Get the web keys.** *Project settings (gear icon) → General → Your apps → Web (`</>`)*. Give it a nickname, register it, and copy the `firebaseConfig` object into `js/config.js` as `firebase: { ... }`. These keys are not secret: the rules decide who can read what.
6. **Allow your address.** After the site is online, add its domain (for example `yourname.github.io`) in *Authentication → Settings → Authorized domains*.

## What the database holds

- `students/{uid}`: each student's progress. Students read and write only their own; the teacher reads everyone's.
- `homework/{id}`: homework the teacher sets. Every signed-in student can read it.
- `teacher/access`: never written. Only the teacher may read it, so the site uses a successful read to show the teacher page.

## Free limits

The free Spark plan includes 50,000 document reads and 20,000 writes a day, far more than one class needs.
