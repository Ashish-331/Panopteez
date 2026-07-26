export function formatRelativeTime(timestamp) {
  const seconds = Math.max(Math.floor((Date.now() - timestamp) / 1000), 0);

  if (seconds < 60) {
    return `${seconds}s ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatTime(time) {
  let ago = Math.floor((Date.now() - time) / 1000);

  let timeStr = "";

  const hour = Math.floor(ago / 3600);
  ago %= 3600;

  const min = Math.floor(ago / 60);
  ago %= 60;

  const sec = ago;

  if (hour) {
    timeStr += `${hour}hr`;
  }

  if (min) {
    if (timeStr) timeStr += " ";
    timeStr += `${min}min`;
  }

  if (sec || timeStr === "") {
    if (timeStr) timeStr += " ";
    timeStr += `${sec}sec`;
  }

  return `${timeStr} ago`;
}

export function formatMemory(memMB) {
  if (memMB >= 1024) {
    return `${(memMB / 1024).toFixed(1)} GB`;
  }

  return `${memMB.toFixed(0)} MB`;
}
