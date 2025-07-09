export const getAvatarSeed = (email) => {
  const key = `avatar-seed-${email}`;
  let seed = localStorage.getItem(key);

  if (!seed) {
    seed = Math.random().toString(36).substring(2, 15);
    localStorage.setItem(key, seed);
  }

  return seed;
};
