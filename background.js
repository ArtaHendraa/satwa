// The timer started from the search bar ("25m", then Enter) ends here: an alarm wakes this worker,
// which says so in a notification, open new tab or not. The new tab shows the countdown itself.

const TIMER_KEY = "asciiNewtab.timer"; // { endsAt, total } in chrome.storage.local, set by newtab.js
const TIMER_ALARM = "asciiNewtab.timer";

// 1500000 → "25 min", 5400000 → "1 h 30 min", 45000 → "45 s"
function timerLabel(ms) {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  const parts = [];
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (rest || !parts.length) parts.push(`${rest} s`);
  return parts.join(" ");
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== TIMER_ALARM) return;
  const { [TIMER_KEY]: timer } = await chrome.storage.local.get(TIMER_KEY);
  if (!timer) return; // stopped in the meantime
  chrome.notifications.create(TIMER_ALARM, {
    type: "basic",
    iconUrl: "icons/icon128.png",
    title: "Time's up",
    message: `Your ${timerLabel(timer.total)} timer is done.`,
    priority: 2,
  });
});

// clicking the notification opens a new tab, where the animals are waiting
chrome.notifications.onClicked.addListener((id) => {
  if (id !== TIMER_ALARM) return;
  chrome.notifications.clear(id);
  chrome.tabs.create({});
});
