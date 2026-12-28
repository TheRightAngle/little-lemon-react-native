# Little Lemon

An Expo SDK 54 capstone draft for iOS and Android. The [Figma wireframes](./wireframe.png) show the layout for onboarding, the menu and the profile.

## Setup

From this folder, run `npm ci` and then `npm start`. Open the project on iOS or Android with an Expo SDK 54 compatible client or development build. The first menu load needs an internet connection to reach the course feed. Later visits can use the SQLite cache. Menu images use the device image cache when available.

Profile details and notification preferences are saved locally. Logging out clears the profile. The switches record preferences for future use.

## Verification

Dependencies installed locally and `npm run typecheck` passed. No simulator was available. Device layout, accessibility, onboarding and profile persistence, logout, and online and offline menu behavior remain untested.
