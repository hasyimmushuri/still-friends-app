# still friends?

`still friends?` is a simple relationship tracker built to solve a common adult problem: drifting apart without meaning to. Once work, NS, and daily responsibilities pile up, weeks turn into months and you realize you have not checked in on your closest friends.

Most reminder apps feel too corporate, like you are managing clients instead of friendships, while regular social media adds clutter without helping you actually catch up. `still friends?` keeps things focused and intentional: no endless scrolling or engagement traps, just a deliberate way to keep track of the people who matter.

---

## Preview

| 1. Set Closeness Tier | 2. Track Your Circle |
| :---: | :---: |
| <img src="assets/screenshots/intertwined.jpg" width="260" alt="Tier Selection" /> | <img src="assets/screenshots/overview.jpg" width="260" alt="Friendships Summary" /> |

| 3. In-Person Proximity Check-In | 4. Hangout Notes & Streaks |
| :---: | :---: |
| <img src="assets/screenshots/proximity_confirmed.jpg" width="260" alt="In-Person Check-In Modal" /> | <img src="assets/screenshots/david_note.jpg" width="260" alt="Updated Streak and Hangout Note" /> |

---

## How It Works

### 1. Simple Setup
- **Add your circle:** Enter a friend's name and sort them into one of three closeness tiers based on how often you want to stay in touch:
  - **super close!:** 14 days before a check-in is due
  - **the homies:** 30 days
  - **the day 1s:** 90 days
- **Backdate your history:** Pick the date you first became friends so the app tracks how long you have known each other.

### 2. Intentional, Distraction-Free Tracking
- **At-a-glance status:** Each friend shows how many days have passed since your last hangout or catch-up, your current streak, and total days known.
- **Purposeful resets:** Resets are not automatic. You have to intentionally open the app and tap to check in after catching up, turning a quick tap into a deliberate habit rather than passive background tracking.
- **Offline-first right now:** Currently runs locally on your phone via `AsyncStorage` so the core loop works immediately, with accounts and cloud sync planned next.

---

## Roadmap

### Phase 1: Core Tracker (Done)
- Minimalist lowercase interface designed for quick, purposeful check-ins.
- 3-step onboarding with custom tiers and friendship start dates.
- Local phone storage so streaks and contacts work immediately offline.

### Phase 2: In-Person Proximity Check-Ins (In Progress)
- **Built so far:** In-person check-in modal with simulated proximity scan and optional hangout notes saved to each friend's history.
- **Up next:** Replace the simulation with real peer-to-peer proximity detection (via the Android Nearby Connections API) so two friends physically together can confirm an in-person check-in side by side for a verified hangout streak.

### Phase 3: Accounts, Cloud Sync & Shared Accountability (Future)
- **Accounts & cloud backup:** Let users sign in so streaks, friend lists, and history sync across devices instead of staying on one phone.
- **Shared streaks & mutual FOMO:** Link profiles with friends so both sides share the exact same live countdown and streak. Just like classic streak mechanics, seeing a shared timer tick down creates friendly social pressure where neither person wants to be the one who lets the streak break, turning a passive tracker into an organic reason to meet up.

---

## Tech Stack & Setup

Built with **React Native (Expo)** and **AsyncStorage** for Android.

1. Clone the repository and install dependencies:
   ```bash
   git clone [https://github.com/hasyimmushuri/still-friends-app.git](https://github.com/hasyimmushuri/still-friends-app.git)
   cd still-friends-app
   npm install