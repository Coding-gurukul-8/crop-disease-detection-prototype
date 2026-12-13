# Known issues and limits

- **Predictions are fake.** The mock picks a class from the file name; it does not look at the image.
- **Mock data is not secure.** Accounts, including plain-text passwords, live in browser storage. Never enter a real password.
- **Storage full or disabled:** the app keeps working from memory, but new data and possibly the login are lost on reload.
- **"This is your first login"** shows only right after signup, because the mock records `last_login_at` on each login.
- **Login after logout** can return you to the page you logged out from instead of the dashboard.
- **Phones:** wide tables need a sideways swipe.
- **Fonts** load from Google Fonts; without internet the system font is used.
- **Not built:** camera capture, real password reset (the Forgot password page is mock-only and sends no email), photo removal, command palette (the tour's last step says so), translated text (the language choice is saved but the UI stays English).
- **Landing page:** the stats band is sample data and labelled so; Field tracking, Multilingual and Works offline carry a "Coming soon" badge until built. Legal pages are PLACEHOLDER text.
- **Remember me:** unchecked keeps the login in sessionStorage (gone when the tab closes); the mock database itself still lives in localStorage.
- **Testing:** headless Chromium only. There are no automated tests in the repo, and the error boundary screen has not been triggered.
- **Backend (`../backend`)** is a prototype: the model is a stand-in, there is no login rate limiting or database migration, uploaded images are readable by anyone who has their random URL, and tokens last 7 days with no revocation.
- **With the mock off** there is no demo banner, demo account button or Demo tools. Type the demo login by hand, and reset data by deleting the backend's `data/` folder.
