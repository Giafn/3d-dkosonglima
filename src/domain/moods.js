export const MOODS = { day: "Siang", sunset: "Sore", night: "Malam" };
export const nextMood = (mood) => {
  const ids = Object.keys(MOODS);
  return ids[(ids.indexOf(mood) + 1) % ids.length];
};
