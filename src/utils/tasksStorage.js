const key = "taskManager.tasks.v1";

/*
  tasksStorage.js:
  - Isolates localStorage access for task persistence
  - Provides safe read/write helpers with graceful fallbacks
  - Versioned key allows future schema changes without breaking old data
*/

export function readTasksFromStorage() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Corrupt or unreadable data falls back to an empty list
    return [];
  }
}

export function writeTasksToStorage(tasks) {
  try {
    localStorage.setItem(key, JSON.stringify(tasks));
    return true;
  } catch {
    // Storage may fail (quota exceeded, private mode, etc.)
    return false;
  }
}