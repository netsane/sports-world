import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { bootstrap } from '../lib/api';
import type {
  BootstrapPayload,
  Club,
  Country,
  Festival,
  MediaItem,
  NewsItem,
  Sport,
  SportEvent,
} from '../types';

type DataContextValue = {
  loading: boolean;
  error: string;
  serverTime: string;
  countries: Country[];
  clubs: Club[];
  sports: Sport[];
  festivals: Festival[];
  events: SportEvent[];
  news: NewsItem[];
  media: MediaItem[];
  reload: () => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({
  children,
  enabled,
}: {
  children: React.ReactNode;
  enabled: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverTime, setServerTime] = useState('');
  const [countries, setCountries] = useState<Country[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [events, setEvents] = useState<SportEvent[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data: BootstrapPayload = await bootstrap();
      setCountries(data.countries || []);
      setClubs(data.clubs || []);
      setSports(data.sports || []);
      setFestivals(data.festivals || []);
      setEvents(data.events || []);
      setNews(data.news || []);
      setMedia(data.media || []);
      setServerTime(data.serverTime || new Date().toISOString());
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : 'Failed to load data. Is the API running on :4001?';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void reload();
  }, [enabled, reload]);

  const value = useMemo(
    () => ({
      loading,
      error,
      serverTime,
      countries,
      clubs,
      sports,
      festivals,
      events,
      news,
      media,
      reload,
    }),
    [
      loading,
      error,
      serverTime,
      countries,
      clubs,
      sports,
      festivals,
      events,
      news,
      media,
      reload,
    ]
  );

  return (
    <DataContext.Provider value={value}>{children}</DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
