/**
 * achievements.js
 * Evaluates ACHIEVEMENTS (see data.js) against the visited-stops set in
 * localStorage and renders badge grids wherever #achievements-grid exists.
 */

function getVisitedIds() {
  return new Set(Storage.get('visited', []));
}

function isAchievementUnlocked(achievement, visited) {
  switch (achievement.rule) {
    case 'anyVisited':
      return visited.size > 0;
    case 'allVisited':
      return TRIP_STOPS.every((s) => visited.has(s.id));
    case 'allOf':
      return achievement.ids.every((id) => visited.has(id));
    case 'anyOf':
      return achievement.ids.some((id) => visited.has(id));
    default:
      return false;
  }
}

function getUnlockedAchievements() {
  const visited = getVisitedIds();
  return ACHIEVEMENTS.map((a) => ({
    ...a,
    unlocked: isAchievementUnlocked(a, visited),
  }));
}

function renderAchievements(containerId = 'achievements-grid') {
  const container = document.getElementById(containerId);
  if (!container) return;
  const withStatus = getUnlockedAchievements();
  container.innerHTML = withStatus.map((a) => `
    <div class="badge ${a.unlocked ? 'badge--unlocked' : 'badge--locked'}" title="${a.desc}">
      <span class="badge__icon">${a.icon}</span>
      <span class="badge__label">${a.label}</span>
      ${a.unlocked ? '<span class="badge__check"><i class="fa-solid fa-check"></i></span>' : '<i class="fa-solid fa-lock badge__lock"></i>'}
    </div>
  `).join('');
}

function newlyUnlockedSinceLastCheck() {
  const previous = new Set(Storage.get('achievements_seen', []));
  const current = getUnlockedAchievements().filter((a) => a.unlocked);
  const fresh = current.filter((a) => !previous.has(a.id));
  Storage.set('achievements_seen', current.map((a) => a.id));
  return fresh;
}
