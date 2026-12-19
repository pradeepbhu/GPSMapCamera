import { useEffect, useState } from 'react';
import { NativeModules, DeviceEventEmitter, Platform } from 'react-native';
import GPS from 'react-native-geolocation-service';
import { APP_CONFIG as C } from '../../../config/app.config';
import { Settings, Fix, db } from '../../store';
import { cached, enrich, permission } from './LocationService';
import {
  allowLookup,
  Availability,
  currentFix,
  problem,
  validFix,
} from './availability';
import { heading } from '../format';
export async function readAvailability(): Promise<Availability> {
  try {
    return (await NativeModules.DeviceAddress?.availability?.()) ?? {};
  } catch {
    return {};
  }
}
export function useFix(active: boolean, s: Settings, now: number) {
  const [fix, set] = useState<Fix>(),
    [direction, turn] = useState<string>(),
    [status, statusSet] = useState('Finding GPS');
  const [refreshId, refresh] = useState(0);
  const [services, setServices] = useState<Availability>();
  const location = services?.location;
  const internet = services?.internet;
  const offline = internet === false;
  useEffect(() => {
    if (!active) {
      setServices(undefined);
      return;
    }
    let live = true,
      checking = false;
    async function check() {
      if (checking) return;
      checking = true;
      const result = await readAvailability();
      checking = false;
      if (live)
        setServices(old =>
          old &&
          old.internet === result.internet &&
          old.location === result.location
            ? old
            : result,
        );
    }
    check();
    const timer = setInterval(check, 3000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [active, refreshId]);
  const checked = !!services;
  const [point, setPoint] = useState<Fix>();
  useEffect(() => {
    if (!active || !point || location === false) return;
    let live = true;
    enrich(
      point,
      allowLookup(s.online, internet, point, Date.now())
        ? s
        : { ...s, online: false },
      v => {
        if (live)
          set(old => (old?.time === point.time ? { ...old, ...v } : old));
      },
    );
    return () => {
      live = false;
    };
  }, [active, point, location, internet, s]);
  useEffect(() => {
    if (!active || !C.features.gps || !checked || location === false) {
      set(undefined);
      setPoint(undefined);
      turn(undefined);
      statusSet('Finding GPS');
      return;
    }
    let newest = 0;
    let renewal: ReturnType<typeof setInterval> | undefined;
    let satellite: { remove: () => void } | undefined;
    let live = true,
      id: number | undefined,
      compass: any;
    statusSet('Finding GPS');
    set(undefined);
    setPoint(undefined);
    turn(undefined);
    permission()
      .then(ok => {
        if (!live) return;
        if (!ok) {
          statusSet('GPS denied');
          return;
        }
        const update = (point: Fix) => {
          set(point);
          statusSet(
            point.cached ? 'Last fix' : '±' + Math.ceil(point.accuracy) + ' m',
          );
          setPoint(point);
        };
        const old = cached(s);
        if (old && validFix(old, Date.now())) update({ ...old, cached: true });
        if (C.features.compass)
          try {
            compass = require('react-native-compass-heading').default;
            compass
              .start(
                4,
                ({
                  heading: h,
                  accuracy: a,
                }: {
                  heading: number;
                  accuracy: number;
                }) => {
                  if (live)
                    turn(
                      Number.isFinite(h) && h >= 0 && a >= 0
                        ? heading(h)
                        : undefined,
                    );
                },
              )
              .catch(() => {});
          } catch {}
        const record = (
          lat: number,
          lon: number,
          accuracy: number,
          timestamp: number,
        ) => {
          if (!live) return;

          const time = Date.now();
          const point = {
            lat,
            lon,
            accuracy,
            time: timestamp,
            cached: time - timestamp > 60000,
          };
          if (!validFix(point, time) || timestamp <= newest) return;
          newest = timestamp;
          if (C.features.offlineGps && s.offline)
            db.set('fix', JSON.stringify(point));
          update(point);
        };
        const success = (p: GPS.GeoPosition) =>
          record(
            p.coords.latitude,
            p.coords.longitude,
            p.coords.accuracy,
            p.timestamp,
          );
        const error = (e: GPS.GeoError) => {
          if (!live) return;
          if (e.code === 1) {
            set(undefined);
            setPoint(undefined);
            statusSet('GPS denied');
            return;
          }
          if (newest) return;
          statusSet(e.code === 3 ? 'GPS timeout' : 'GPS unavailable');
          if (
            Platform.OS === 'android' &&
            !satellite &&
            NativeModules.DeviceAddress?.startSatellite
          ) {
            satellite = DeviceEventEmitter.addListener(
              'gpsCameraSatelliteFix',
              (v: Fix) => record(v.lat, v.lon, v.accuracy, v.time),
            );
            NativeModules.DeviceAddress.startSatellite();
          }
        };
        const locate = () =>
          GPS.getCurrentPosition(success, error, {
            timeout: C.api.gps.timeout,
            maximumAge: 10000,
            enableHighAccuracy: s.accurate,
            showLocationDialog: false,
          });
        locate();
        renewal = setInterval(() => {
          if (live && newest && Date.now() - newest > 40000) locate();
        }, 45000);
        id = GPS.watchPosition(success, error, {
          enableHighAccuracy: s.accurate,
          distanceFilter: 15,
          interval: 10000,
          showLocationDialog: false,
        });
      })
      .catch(() => {
        if (live) statusSet('GPS unavailable');
      });
    return () => {
      live = false;
      if (renewal) clearInterval(renewal);
      if (satellite) {
        satellite.remove();
        NativeModules.DeviceAddress.stopSatellite();
      }
      if (id !== undefined) GPS.clearWatch(id);
      compass?.stop().catch(() => {});
    };
  }, [active, s, refreshId, checked, location]);
  const visible =
    active && checked && location !== false ? currentFix(fix, now) : undefined;
  const issue = C.features.gps
    ? problem(location, status, visible, offline)
    : undefined;
  return {
    refresh: () => refresh(x => x + 1),
    fix: visible,
    direction,
    issue,
    offline,
    status: !C.features.gps
      ? 'GPS off'
      : location === false
      ? 'GPS off'
      : visible?.cached
      ? 'Last fix'
      : status,
  };
}
