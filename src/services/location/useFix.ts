import { useEffect, useState } from 'react';
import GPS from 'react-native-geolocation-service';
import { APP_CONFIG as C } from '../../../config/app.config';
import { Settings, Fix, db } from '../../store';
import { cached, enrich, permission } from './LocationService';
import { heading } from '../format';
export function useFix(active: boolean, s: Settings) {
  const [fix, set] = useState<Fix>(),
    [direction, turn] = useState<string>(),
    [status, statusSet] = useState('Finding GPS');
  const [refreshId, refresh] = useState(0);
  useEffect(() => {
    if (!active || !C.features.gps) return;
    let live = true,
      id: number | undefined,
      compass: any;
    statusSet('Finding GPS');
    set(undefined);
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
          enrich(point, s, v => {
            if (live)
              set(old => (old?.time === point.time ? { ...old, ...v } : old));
          });
        };
        const old = cached(s);
        if (old) update({ ...old, cached: true });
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
        const success = (p: GPS.GeoPosition) => {
          if (!live) return;
          const { latitude: lat, longitude: lon, accuracy } = p.coords;
          const point = {
            lat,
            lon,
            accuracy,
            time: p.timestamp,
            cached: Date.now() - p.timestamp > 60000,
          };
          if (C.features.offlineGps && s.offline)
            db.set('fix', JSON.stringify(point));
          update(point);
        };
        const error = () => {
          if (live) statusSet('GPS unavailable');
        };
        GPS.getCurrentPosition(success, error, {
          timeout: C.api.gps.timeout,
          maximumAge: 10000,
          enableHighAccuracy: s.accurate,
          showLocationDialog: false,
        });
        id = GPS.watchPosition(success, error, {
          enableHighAccuracy: s.accurate,
          distanceFilter: 15,
          interval: 10000,
          showLocationDialog: false,
        });
      })
      .catch(() => statusSet('GPS unavailable'));
    return () => {
      live = false;
      if (id !== undefined) GPS.clearWatch(id);
      compass?.stop().catch(() => {});
    };
  }, [active, s, refreshId]);
  return {
    refresh: () => refresh(x => x + 1),
    fix,
    direction,
    status: C.features.gps ? status : 'GPS off',
  };
}
