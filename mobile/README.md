# Callyzer - React Native Android App

A mobile call analytics application built with React Native that syncs with your Callyzer backend.

## Features

- 📱 **Automatic Call Logging** - Sync call history from your Android device
- 📊 **Dashboard Analytics** - View call metrics, trends, and top performers
- 📞 **Call Management** - Log, filter, search, and delete calls
- 👥 **Lead Management** - Track leads with status, notes, and call history
- 👨‍👩‍👧‍👦 **Team Management** - Admin view for team performance (admin only)
- 🔔 **Push Notifications** - Missed call alerts and daily/weekly reports
- 📴 **Offline Support** - Queue actions when offline, sync when back online

## Prerequisites

- Node.js >= 18
- React Native CLI
- Android Studio with SDK installed
- JDK 17+

## Installation

### 1. Clone and Install Dependencies

```bash
cd mobile
npm install
# or
yarn install
```

### 2. Update Backend URL

Edit `src/services/api.js` and update the `API_BASE_URL`:

```javascript
const API_BASE_URL = 'https://your-backend-url.com/api';
```

### 3. Android Setup

#### Configure Android Permissions

Add these permissions to `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.READ_CALL_LOG" />
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

#### Install react-native-call-log

For automatic call log syncing:

```bash
yarn add react-native-call-log
cd android && ./gradlew clean
```

### 4. Run the App

```bash
# Start Metro bundler
yarn start

# Run on Android device/emulator
yarn android
```

## Project Structure

```
mobile/
├── App.js                    # Main app entry
├── index.js                  # React Native entry
├── package.json              # Dependencies
├── src/
│   ├── components/           # Reusable components
│   │   └── MetricCard.js
│   ├── context/              # React Context
│   │   └── AuthContext.js
│   ├── navigation/           # Navigation setup
│   │   └── AppNavigator.js
│   ├── screens/              # App screens
│   │   ├── LoginScreen.js
│   │   ├── RegisterScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── CallsScreen.js
│   │   ├── LeadsScreen.js
│   │   ├── TeamScreen.js
│   │   └── SettingsScreen.js
│   ├── services/             # API & Device services
│   │   ├── api.js
│   │   ├── callLogService.js
│   │   ├── notificationService.js
│   │   └── offlineService.js
│   └── utils/                # Helpers & Theme
│       ├── helpers.js
│       └── theme.js
```

## API Integration

The app connects to your Callyzer backend API:

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/login` | User login |
| `POST /api/auth/register` | User registration |
| `GET /api/calls` | Get call logs |
| `POST /api/calls` | Create call log |
| `GET /api/leads` | Get leads |
| `GET /api/analytics/dashboard` | Dashboard stats |
| `GET /api/teams` | Get teams (admin) |

## Key Features Implementation

### Automatic Call Sync

The app can automatically sync calls from your Android device:

```javascript
import { CallLogService } from './src/services/callLogService';

// Request permissions
await CallLogService.requestPermissions();

// Sync calls to server
const result = await CallLogService.syncCallLogs(api.createCall);
```

### Push Notifications

Notifications for missed calls and reports:

```javascript
import { NotificationService } from './src/services/notificationService';

// Show notification
NotificationService.showNotification('Missed Call', 'From John Doe');

// Schedule daily report
NotificationService.scheduleNotification('Daily Summary', message, date);
```

### Offline Support

Queue actions when offline:

```javascript
import { OfflineService } from './src/services/offlineService';

// Check connectivity
const isOnline = await OfflineService.isOnline();

// Queue action for later
if (!isOnline) {
  await OfflineService.queueAction({type: 'CREATE_CALL', data: callData});
}
```

## Building for Production

### Generate Signed APK

1. Generate a keystore:
```bash
keytool -genkeypair -v -storetype PKCS12 -keystore my-upload-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

2. Configure `android/gradle.properties`:
```properties
MYAPP_UPLOAD_STORE_FILE=my-upload-key.keystore
MYAPP_UPLOAD_KEY_ALIAS=my-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=*****
MYAPP_UPLOAD_KEY_PASSWORD=*****
```

3. Build release APK:
```bash
cd android
./gradlew assembleRelease
```

The APK will be at `android/app/build/outputs/apk/release/app-release.apk`

## Design System

The app uses a consistent design system matching the web dashboard:

- **Primary Color**: `#0066FF` (Electric Azure)
- **Background**: `#F8FAFC` (Light Gray)
- **Success**: `#10B981` (Green)
- **Danger**: `#EF4444` (Red)
- **Warning**: `#F59E0B` (Orange)

## Troubleshooting

### Metro Bundler Issues
```bash
yarn start --reset-cache
```

### Android Build Issues
```bash
cd android
./gradlew clean
cd ..
yarn android
```

### Call Log Permission Denied
Ensure the app has "Phone" and "Call Log" permissions in Android Settings.

## License

MIT License - Callyzer 2024
