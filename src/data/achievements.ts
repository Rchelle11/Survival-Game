import type { SaveData } from '../types/game';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  reward: number;
  check: (save: SaveData) => boolean;
}

const completedCount = (s: SaveData) => Object.values(s.levels).filter((l) => l.completed).length;
const starCount = (s: SaveData) => Object.values(s.levels).reduce((a, l) => a + l.stars, 0);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-steps', name: 'First Steps', description: 'Complete your first level.', reward: 25, check: (s) => completedCount(s) >= 1 },
  { id: 'flawless', name: 'Bone Dry', description: 'Finish a level without losing a life.', reward: 40, check: (s) => Object.values(s.levels).some((l) => l.flawless) },
  { id: 'three-stars', name: 'Superstar', description: 'Earn 3 stars on any level.', reward: 40, check: (s) => Object.values(s.levels).some((l) => l.stars >= 3) },
  { id: 'halfway', name: 'Halfway There', description: 'Complete 5 Ocean levels.', reward: 75, check: (s) => completedCount(s) >= 5 },
  { id: 'ocean-master', name: 'Ocean Survivor', description: 'Complete all 10 Ocean levels.', reward: 200, check: (s) => completedCount(s) >= 10 },
  { id: 'star-collector', name: 'Star Collector', description: 'Collect 20 stars.', reward: 100, check: (s) => starCount(s) >= 20 },
  { id: 'rich', name: 'Treasure Hunter', description: 'Earn 1000 coins in total.', reward: 100, check: (s) => s.totalCoinsEarned >= 1000 },
  { id: 'splash', name: 'Making a Splash', description: 'Fall into the water 10 times.', reward: 20, check: (s) => s.stats.falls >= 10 },
];

export const getAchievement = (id: string) => ACHIEVEMENTS.find((a) => a.id === id);
