import { createContext, useContext } from 'react';
import { WORLDS, type WorldTheme } from '../../data/worlds';

export const ThemeContext = createContext<WorldTheme>(WORLDS[0].theme);
export const useWorldTheme = () => useContext(ThemeContext);
