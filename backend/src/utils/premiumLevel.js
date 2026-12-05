function resolvePremiumLevel(plan) {
  const name = String(plan?.name || '').toLowerCase();
  const dailyExits = Number(plan?.daily_exits || 0);
  const price = Number(plan?.price || 0);

  if (name.includes('vip') || dailyExits >= 8 || price >= 150) return 'vip';
  if (name.includes('premium') || name.includes('mensile') || dailyExits >= 4 || price >= 30) {
    return 'premium';
  }
  return 'basic';
}

module.exports = { resolvePremiumLevel };