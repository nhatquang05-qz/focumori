# Focumori — Google Play Release Checklist & Store Drafts

> **Status:** Pre-Monetization Code Complete — **NOT yet Google Play production-ready** until physical Android QA, final-art sign-off, signing credentials, and Play Console review are completed.

## 1. Store Listing Drafts

### English (en-US)
- **Title:** Focumori — Focus Timer & Cozy Garden
- **Short Description (<= 80 chars):** Every minute grows a little world. Focus deeply and cultivate your cozy garden.
- **Full Description:**
  Turn everyday study and deep-work sessions into a calm, living sanctuary. Focumori combines a reliable offline focus timer (Quick Focus, Pomodoro, Deep Focus, Custom, and Stopwatch) with cozy botanical garden building.
  - Complete focus sessions to earn Leaf, gain EXP, and grow 20 charming botanical species alongside Mori.
  - Arrange your plants, stone paths, lanterns, and storybook cottages in an interactive isometric garden.
  - Track your progress with honest statistics, 28-day activity heatmaps, streaks, daily missions, and 26 offline achievements.
  - 100% offline-first with local backup and restore — no account required and zero distractions during focus.

### Vietnamese (vi-VN)
- **Tiêu đề:** Focumori — Đồng hồ tập trung & Khu vườn nhỏ
- **Mô tả ngắn (<= 80 ký tự):** Mỗi phút tập trung nuôi lớn một thế giới nhỏ. Học sâu và trồng vườn ấm cúng.
- **Mô tả đầy đủ:**
  Biến từng giờ học tập và làm việc mỗi ngày thành một khu vườn bình yên sống động. Focumori kết hợp bộ đếm tập trung ngoại tuyến đáng tin cậy (Nhanh, Pomodoro, Chuyên sâu, Tùy chỉnh, Bấm giờ) cùng lối chơi chăm vườn ấm cúng.
  - Hoàn thành phiên tập trung để nhận Lá, tích lũy EXP và ươm trồng 20 loài thực vật đáng yêu cùng Mori.
  - Bài trí cây xanh, lối đá, đèn lồng và nhà gỗ trong khu vườn isometric tương tác mượt mà.
  - Theo dõi thói quen qua biểu đồ thống kê, bản đồ nhiệt 28 ngày, chuỗi ngày, nhiệm vụ ngày và 26 thành tựu ngoại tuyến.
  - Hoạt động 100% ngoại tuyến kèm sao lưu/khôi phục cục bộ — không cần tài khoản, không làm phiền khi đang tập trung.

## 2. Privacy Policy Draft (Pre-Monetization Offline MVP)
- **Data Collection:** Focumori (pre-monetization build) operates 100% offline with no backend server, no user accounts, no analytics SDKs, no crash-reporting SDKs, and no advertising SDKs.
- **Local Storage:** All focus sessions, settings, wallet balances, plants, and garden layouts are stored locally on the user's device in SQLite (`focumori.db`) and AsyncStorage.
- **User-Initiated Backups:** Exporting a backup generates a local JSON file shared only through apps explicitly chosen by the user via the Android share sheet.
- **Permissions:** Only optional local notification permission (`POST_NOTIFICATIONS` on Android 13+) when requested contextually. Microphone (`RECORD_AUDIO`), location, contacts, and camera permissions are **not** requested.
- *(Note: Re-audit Privacy Policy & Data Safety declarations before adding Google AdMob in the monetization phase.)*

## 3. Google Play Data Safety Inventory (Current Build)
- **Collects or shares user data with third parties:** No (verified against `package.json` and `app.json` — zero analytics, ad, or cloud SDKs installed).
- **Data encrypted in transit:** Not applicable (no network transmission).
- **Data deletion mechanism:** Built-in Settings -> **Reset All Data** or app uninstallation.

## 4. Visual & Store Asset Checklist
- [ ] Final full-bleed `512×512` Play Store icon (replace prototype `app-icon.png` with pre-baked rounded corners).
- [ ] Final vector-derived `android-icon-monochrome.png` silhouette.
- [ ] `1024×500` Feature Graphic (PNG/JPEG, no transparency).
- [ ] Minimum 4–8 real Android portrait screenshots (`1080×1920` or `1080×2400`) captured from a real device/emulator covering Focus, Isometric Garden, Collection, Shop, Statistics, and Rewards (EN & VI).

## 5. Technical Release Gate
- [ ] Target Android API level compliant with current Google Play policy (verify Expo SDK 58 `targetSdkVersion` at build time).
- [ ] Signed `.aab` built via `eas build --platform android --profile production`.
- [ ] Completed `docs/MANUAL_ANDROID_QA.md` on physical Android hardware.
- [ ] Internal Testing -> Closed Testing (Google Play personal account 14-day/tester requirement if applicable) -> Production rollout.
