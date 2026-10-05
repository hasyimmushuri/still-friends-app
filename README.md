# still friends?

`still friends?` is a minimalist, zero-dependency relationship tracking application created to solve a uniquely modern problem: the silent drift of adult life. As schedules fill up with work and responsibilities, it becomes easy to accidentally ghost close friends simply because time slips away. 

This app acts as a low-friction visual dashboard that keeps track of when you last linked up with your crew, ensuring no bond gets forgotten in the noise of daily life.
---

## Technical Stack

* **Framework:** React Native (Expo)
* **Storage:** `@react-native-async-storage/async-storage`
* **Native Modules:** `@react-native-community/datetimepicker`

---

## Core Features & System Architecture

### 1. Minimalist Design System
* High-contrast typography utilizing zero-capitalization lowercase styling.
* Off-white background canvas (`#fbf9f5`) paired with bold charcoal elements and non-rounded container borders.

### 2. Startup & Onboarding Flow
* **Simulated Splash Screen:** Cold-start loading sequence featuring a thin progress indicator (2px height).
* **3-Step Onboarding Wizard:**
  1. **Name Intake:** Input field for adding new contact handles.
  2. **Tier Selection:** Categorization into interaction frequency buckets (`the trusted ones`, `the homies`, `the day 1s`).
  3. **Calendar Integration:** Android system date picker integration (`DateTimePickerAndroid`) to backdate connection origins and calculate total lifetime days.

### 3. Local Data Persistence
* Full state integration with `AsyncStorage` using the key `@still_friends_bonds`.
* Persistent state handling for adding friends, removing contacts, and resetting interaction counters across app restarts.

### 4. Dashboard & Tracking
* **Metric Counters:** Live tracking for drift days, connection streaks, and total days known.
* **Drift Reset:** In-app reset trigger that zeroes the drift timer, restores status to `safe`, and increments the connection streak counter.
* **Contact Removal:** Contact deletion supported by native confirmation prompts.

---

## Interaction Tiers

* **the trusted ones:** 14-day threshold before status transitions to `drifting...`.
* **the homies:** 30-day interaction rhythm.
* **the day 1s:** 90-day interaction rhythm.

---

## Local Development Setup

### Prerequisites
* Node.js (v18 or higher)
* Expo Go app installed on an Android test device

### Installation & Execution

1. Clone the repository:
   ```bash
   git clone [https://github.com/YOUR_USERNAME/still-friends-app.git](https://github.com/YOUR_USERNAME/still-friends-app.git)
   cd still-friends-app
