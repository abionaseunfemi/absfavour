import { useState, useEffect, useCallback } from "react";
import { fetchWeather, useStored, METRIC } from "./lib.js";
import UnitsMenu from "./components/UnitsMenu.jsx";
import SearchBar from "./components/SearchBar.jsx";
import Current from "./components/Current.jsx";
import DailyForecast from "./components/DailyForecast.jsx";
import HourlyForecast from "./components/HourlyForecast.jsx";

const DEFAULT_PLACE = { name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.41 };

export default function App() {
  const [units, setUnits] = useStored("units", METRIC);
  const [place, setPlace] = useStored("place", DEFAULT_PLACE);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState({ kind: "load", title: "Loading weather…" });

  const load = useCallback(() => {
    setStatus({ kind: "load", title: "Loading weather…" });
    fetchWeather(place, units)
      .then((d) => { setData(d); setStatus(null); })
      .catch(() => setStatus({ kind: "err", title: "Something went wrong", retry: true,
        msg: "We couldn't connect to the weather service. Check your connection and try again." }));
  }, [place, units]);

  useEffect(load, [load]);

  const select = (p) => setPlace({ name: p.name, country: p.country, latitude: p.latitude, longitude: p.longitude });

  return (
    <div className="wrap">
      <header>
        <span className="logo">☁ Weather Now</span>
        <UnitsMenu units={units} setUnits={setUnits} />
      </header>

      <h1>How's the sky looking today?</h1>
      <SearchBar onSelect={select} onStatus={setStatus} />

      {status && (
        <div className={"status" + (status.kind === "load" ? " sk" : "")}>
          <b>{status.title}</b><span>{status.msg}</span>
          {status.retry && <button className="btn" style={{ display: "block", margin: "14px auto 0" }} onClick={load}>Try again</button>}
        </div>
      )}

      {!status && data && (
        <div className="layout">
          <Current place={place} data={data} />
          <DailyForecast daily={data.daily} />
          <HourlyForecast daily={data.daily} hourly={data.hourly} />
        </div>
      )}
    </div>
  );
}
