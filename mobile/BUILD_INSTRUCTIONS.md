# 🚀 Callyzer Android App - Build Instructions

## Prerequisites
- Computer with **Node.js 18+** installed
- Free **Expo account** (create at https://expo.dev/signup)

---

## Step-by-Step Build Guide

### Step 1: Download the project
Download the `/app/mobile/` folder from this workspace to your computer.

### Step 2: Open Terminal/Command Prompt
Navigate to the mobile folder:
```bash
cd path/to/mobile
```

### Step 3: Install dependencies
```bash
npm install -g eas-cli
npm install
```

### Step 4: Login to Expo
```bash
npx eas login
```
Enter your Expo account credentials.

### Step 5: Configure the project
```bash
npx eas build:configure
```
Select **Android** when prompted.

### Step 6: Build the APK 🎯
```bash
npx eas build --platform android --profile preview
```

**This will:**
1. Upload your code to Expo servers
2. Build the APK in the cloud (~10-15 minutes)
3. Send you an email with the download link

### Step 7: Install on your phone
1. Check your email for the build completion notification
2. Open the link on your Android phone
3. Download and install the APK
4. **Important:** You may need to enable "Install from unknown sources" in your phone settings

---

## 📱 After Installation

1. Open **Callyzer** app
2. Register a new account or login
3. Go to **Settings** → Tap **"Call Log Access"** to enable auto-sync
4. Grant the permission when prompted
5. Go to **Calls** → Tap the **sync button** (🔄) to sync your call history

---

## Quick Reference Commands

| Command | Purpose |
|---------|---------|
| `npx eas build --platform android --profile preview` | Build APK |
| `npx eas build --platform android --profile production` | Build production APK |
| `npx expo start` | Run in development mode |

---

## Troubleshooting

### "eas command not found"
```bash
npm install -g eas-cli
```

### Build fails
```bash
npx eas build --platform android --profile preview --clear-cache
```

### Need to update backend URL?
Edit `src/services/api.js` line 4:
```javascript
const API_BASE_URL = 'https://your-backend-url.com/api';
```

---

## Need Help?
- Expo Docs: https://docs.expo.dev/
- EAS Build: https://docs.expo.dev/build/introduction/
