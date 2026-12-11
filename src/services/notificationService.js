let counter = 0;

export function createNotification({ type = 'info', title, message, audience = 'all' }) {
  counter += 1;
  return {
    id: `N-${Date.now()}-${counter}`,
    type, // info | success | warning | danger
    title,
    message,
    audience,
    createdAt: Date.now(),
  };
}