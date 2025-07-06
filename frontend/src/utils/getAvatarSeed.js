export const getAvatarSeed = (email) => {
  const key = `avatar-seed-${email}`;
  let seed = sessionStorage.getItem(key);

  if (!seed) {
    seed = Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem(key, seed);
  }

  return seed;
};
