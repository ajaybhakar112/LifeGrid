import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { appReducer, freshState } from './appReducer';
import { withSimulation, withNetwork } from './simulationReducer';
import { withFamilyUpdates } from '../services/familyUpdates';
import { loadState, saveState, STORAGE_KEY } from '../services/storageService';
import { toViewState } from '../utils/simulationUtils';

const AppContext = createContext(null);
const reducer = withNetwork(withFamilyUpdates(withSimulation(appReducer)));

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState() ?? freshState());
  const [now, setNow] = useState(Date.now());
  const view = useMemo(() => toViewState(state), [state]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => saveState(state), [state]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        dispatch({ type: 'HYDRATE', state: JSON.parse(e.newValue) });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return <AppContext.Provider value={{ state: view, dispatch, now }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}