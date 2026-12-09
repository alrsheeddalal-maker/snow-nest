import { useEffect, useState } from 'react';
import { Cloud, CloudSnow, Sun } from 'lucide-react';

const resorts = [
  { name: 'Courchevel', latitude: 45.415, longitude: 6.634 },
  { name: 'Zermatt', latitude: 46.02, longitude: 7.749 },
  { name: 'Chamonix', latitude: 45.924, longitude: 6.869 },
  { name: 'St. Moritz', latitude: 46.498, longitude: 9.838 },
  { name: 'Kitzbühel', latitude: 47.446, longitude: 12.392 },
] as const;

const refreshInterval = 30 * 60 * 1000;
const weatherApi = 'https://api.open-meteo.com/v1/forecast';

type WeatherReading = {
  temperature: number;
  weatherCode: number;
  snowfall: number;
};

type WeatherState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; reading: WeatherReading };

type ForecastResponse = {
  current?: {
    temperature_2m?: unknown;
    weather_code?: unknown;
    snowfall?: unknown;
  };
};

async function fetchResortWeather(
  resort: (typeof resorts)[number],
): Promise<WeatherReading> {
  const params = new URLSearchParams({
    latitude: String(resort.latitude),
    longitude: String(resort.longitude),
    current: 'temperature_2m,weather_code,snowfall',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
    timezone: 'auto',
  });
  const response = await fetch(`${weatherApi}?${params}`);
  if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);

  const payload = (await response.json()) as ForecastResponse;
  const current = payload.current;
  if (
    typeof current?.temperature_2m !== 'number' ||
    typeof current.weather_code !== 'number' ||
    typeof current.snowfall !== 'number'
  ) {
    throw new Error('Weather response is missing current conditions');
  }

  return {
    temperature: current.temperature_2m,
    weatherCode: current.weather_code,
    snowfall: current.snowfall,
  };
}

function weatherDescription(code: number) {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Mountain conditions';
}

function WeatherSection() {
  const [weather, setWeather] = useState<Record<string, WeatherState>>(() =>
    Object.fromEntries(resorts.map(({ name }) => [name, { status: 'loading' }])),
  );

  useEffect(() => {
    let isMounted = true;

    async function refreshWeather() {
      const results = await Promise.all(
        resorts.map(async (resort) => {
          try {
            const reading = await fetchResortWeather(resort);
            return [resort.name, { status: 'ready', reading }] as const;
          } catch {
            return [resort.name, { status: 'unavailable' }] as const;
          }
        }),
      );

      if (isMounted) setWeather(Object.fromEntries(results));
    }

    void refreshWeather();
    const intervalId = window.setInterval(() => void refreshWeather(), refreshInterval);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <section className="weather-section" id="weather" aria-labelledby="weather-title">
      <div className="weather-inner">
        <div className="section-heading weather-heading">
          <div>
            <div className="section-kicker">A little mountain update</div>
            <h2 id="weather-title">Alps Weather</h2>
          </div>
          <p className="section-intro">Current conditions at five favorite ski destinations. Refreshes every 30 minutes.</p>
        </div>

        <div className="weather-grid" aria-live="polite">
          {resorts.map((resort) => {
            const state = weather[resort.name] ?? { status: 'loading' as const };
            const reading = state.status === 'ready' ? state.reading : undefined;
            const Icon = reading
              ? reading.weatherCode >= 71 && reading.weatherCode <= 77 || reading.weatherCode === 85 || reading.weatherCode === 86
                ? CloudSnow
                : reading.weatherCode <= 1
                  ? Sun
                  : Cloud
              : Cloud;

            return (
              <article className="weather-card" key={resort.name} data-testid={`card-weather-${resort.name.toLowerCase().replaceAll(' ', '-')}`}>
                <div className="weather-card-top">
                  <span className={`weather-icon${reading ? ' is-ready' : ''}`} aria-hidden="true"><Icon size={23} strokeWidth={1.7} /></span>
                  <span className="weather-live"><span className="weather-live-dot" /> Alps</span>
                </div>
                <h3>{resort.name}</h3>
                {reading ? (
                  <>
                    <div className="weather-temperature">{Math.round(reading.temperature)}<span>°C</span></div>
                    <p className="weather-condition">{weatherDescription(reading.weatherCode)}</p>
                    <div className="weather-snow"><CloudSnow size={15} aria-hidden="true" /><span>Snowfall</span><strong>{reading.snowfall.toLocaleString(undefined, { maximumFractionDigits: 1 })} cm</strong></div>
                  </>
                ) : state.status === 'loading' ? (
                  <p className="weather-message" role="status">Loading weather…</p>
                ) : (
                  <p className="weather-message" role="status">Weather unavailable</p>
                )}
              </article>
            );
          })}
        </div>
        <p className="weather-attribution">Weather data from Open-Meteo</p>
      </div>
    </section>
  );
}

export default WeatherSection;
