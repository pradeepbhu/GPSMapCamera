import { saveToGallery } from '../services/photo/gallery';
import Video from 'react-native-video';
import { useIsFocused } from '@react-navigation/native';
import { elapsed } from '../services/video/controls';
import { Thumbnail } from '../components/Thumbnail';
import {
  Check,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Trash2,
  Share2,
  FileText,
  Images,
  Camera,
  CalendarDays,
  LocateFixed,
  MapPin,
  Expand,
  MapPinned,
  ChevronRight,
  Compass,
  CloudSun,
  CheckCheck,
  X,
} from 'lucide-react-native';
import { Dock, Empty, Section, IconButton } from '../components/design';
import React, { useState } from 'react';
import {
  Text,
  View,
  Image,
  Pressable,
  Alert,
  FlatList,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { Photo, useLocal, uri, remove } from '../store';
import {
  Button,
  Page,
  MapTile,
  styles as a,
  Input,
  attempt,
  ink,
  green,
} from '../components/ui';
import { details, report, share } from '../services/pdf/PDFService';
import { day, coords } from '../services/format';
import { storage } from '../../config/storage.config';
import { features } from '../../config/features.config';
import { AdSlot } from '../components/ads/AdBanner';
function Actions({
  list,
  done,
  original = false,
}: {
  list: Photo[];
  done: () => void;
  original?: boolean;
}) {
  const [title, set] = useState('Field report'),
    [busy, wait] = useState(false),
    [pdf, openPdf] = useState(false);
  if (!list.length) return null;
  return (
    <View style={[a.card, { padding: 12, gap: 10 }]}>
      {features.pdfExport && !list.some(v => v.kind === 'video') && pdf && (
        <Input label="Report title" value={title} on={set} />
      )}
      <View style={a.row}>
        <Button
          grow
          icon={Share2}
          label={list.length > 1 ? 'Share ' + list.length : 'Share'}
          on={() => attempt(() => share(list, original))}
        />
        {features.pdfExport && !list.some(v => v.kind === 'video') && (
          <Button
            grow
            active
            icon={FileText}
            label={busy ? 'Saving…' : pdf ? 'Create PDF' : 'PDF'}
            on={() => {
              if (!pdf) {
                openPdf(true);
                return;
              }
              if (list.length > storage.maxReportImages) {
                Alert.alert(
                  'Split this report',
                  'Select up to ' +
                    storage.maxReportImages +
                    ' photos per PDF to limit memory use.',
                );
                return;
              }
              if (!busy) {
                wait(true);
                attempt(
                  () => report(list, title),
                  'PDF failed. Try a smaller selection or free up space.',
                ).finally(() => wait(false));
              }
            }}
          />
        )}
        <Button
          grow
          danger
          icon={Trash2}
          label="Delete"
          on={() =>
            Alert.alert(
              'Delete ' + list.length + ' items?',
              'Both copies will be removed.',
              [
                { text: 'Cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () =>
                    attempt(async () => {
                      await remove(list);
                      done();
                    }),
                },
              ],
            )
          }
        />
      </View>
    </View>
  );
}
export function Gallery({ navigation: n, route }: any) {
  const all = useLocal(v => v.photos),
    [query, q] = useState(''),
    [from, start] = useState(''),
    [to, end] = useState(''),
    [asc, sort] = useState(false),
    [ids, select] = useState<string[]>([]),
    [filters, show] = useState(false);
  const width = useWindowDimensions().width;
  const columns = width > 650 ? 5 : 3;
  const w = Math.floor((width - 36 - (columns - 1) * 6) / columns);
  const data = all.filter(
    p =>
      (!route.params?.ids || route.params.ids.includes(p.id)) &&
      (!from || day(p.time) >= from) &&
      (!to || day(p.time) <= to) &&
      details(p).toLowerCase().includes(query.toLowerCase()),
  );
  if (asc) data.reverse();
  const selected = data.filter(p => ids.includes(p.id));
  function toggle(id: string) {
    select(ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]);
  }
  const filtered = !!(from || to || query);
  function clear() {
    start('');
    end('');
    q('');
    show(false);
    select([]);
  }
  return (
    <View style={a.page}>
      <FlatList
        key={columns}
        style={a.page}
        contentContainerStyle={[a.pad, { gap: 6 }]}
        data={data}
        keyExtractor={p => p.id}
        numColumns={columns}
        columnWrapperStyle={{ gap: 6 }}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 12 }}>
            <View style={[a.row, { justifyContent: 'space-between' }]}>
              <Text style={[a.title, { fontSize: 19 }]}>
                {selected.length
                  ? selected.length + ' selected'
                  : data.length + ' item' + (data.length === 1 ? '' : 's')}
              </Text>
              <View style={a.row}>
                <IconButton
                  label={asc ? 'Sort newest first' : 'Sort oldest first'}
                  icon={asc ? ArrowUpWideNarrow : ArrowDownWideNarrow}
                  on={() => sort(!asc)}
                />
                <Button
                  icon={SlidersHorizontal}
                  label="Filter"
                  active={filters || filtered}
                  on={() => show(!filters)}
                />
              </View>
            </View>
            {filters && (
              <View style={a.card}>
                <Input label="Location or coordinates" value={query} on={q} />
                <Section title="Date range" icon={CalendarDays} />
                <Input label="From YYYY-MM-DD" value={from} on={start} />
                <Input label="Through YYYY-MM-DD" value={to} on={end} />
                <Button label="Reset filters" on={clear} />
              </View>
            )}
            {data.length > 0 && (
              <View style={a.row}>
                <Text style={[a.muted, { flex: 1 }]}>
                  {ids.length
                    ? 'Tap to change selection'
                    : 'Hold an item to select'}
                </Text>
                <Pressable
                  style={[a.row, { gap: 5 }]}
                  hitSlop={10}
                  onPress={() => select(ids.length ? [] : data.map(p => p.id))}
                >
                  {ids.length ? (
                    <X size={17} color={green} />
                  ) : (
                    <CheckCheck size={17} color={green} />
                  )}
                  <Text style={{ color: green, fontWeight: '700' }}>
                    {ids.length ? 'Clear' : 'Select all'}
                  </Text>
                </Pressable>
              </View>
            )}
            <Actions list={selected} done={() => select([])} />
            <AdSlot gallery />
          </View>
        }
        ListEmptyComponent={
          <Empty
            icon={Images}
            title={filtered ? 'No matching captures' : 'Your gallery is empty'}
            hint={
              filtered
                ? 'Try a different date or location.'
                : 'Photos and videos you capture on this device will appear here.'
            }
            action={filtered ? 'Clear filters' : 'Open camera'}
            on={filtered ? clear : () => n.navigate('Camera')}
          />
        }
        renderItem={({ item: p }) => {
          const checked = ids.includes(p.id);
          return (
            <Pressable
              onLongPress={() => toggle(p.id)}
              onPress={() =>
                ids.length ? toggle(p.id) : n.navigate('Details', { id: p.id })
              }
              style={{
                width: w,
                height: w,
                overflow: 'hidden',
                borderRadius: 13,
                backgroundColor: ink,
              }}
            >
              <Thumbnail
                item={p}
                style={{ width: w, height: w, opacity: checked ? 0.62 : 1 }}
              />
              {ids.length > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 7,
                    width: 23,
                    height: 23,
                    borderWidth: 1.5,
                    borderColor: 'white',
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: checked ? green : '#0004',
                  }}
                >
                  {checked && <Check size={15} strokeWidth={3} color="white" />}
                </View>
              )}
            </Pressable>
          );
        }}
      />
      {!route.params?.ids &&
        n.getState().routes[n.getState().index - 1]?.name !== 'Camera' && (
          <Dock current="Gallery" />
        )}
    </View>
  );
}
export function Detail({ navigation: n, route }: any) {
  const p = useLocal(v => v.photos.find(v => v.id === route.params.id)),
    [original, set] = useState(false),
    [full, open] = useState(false);
  const focused = useIsFocused();
  if (!p) return null;
  const source = { uri: uri(original ? p.original : p.final) },
    f = p.fix;
  const rows = [
    {
      Icon: Camera,
      label: 'Video',
      value:
        p.kind === 'video'
          ? elapsed(p.duration ?? 0) +
            (p.hasAudio ? ' · Sound on' : ' · Silent') +
            (p.videoStamped && !original ? ' · Stamped' : ' · No visible stamp')
          : undefined,
    },
    {
      Icon: CalendarDays,
      label: 'Captured',
      value: new Date(p.time).toLocaleString(),
    },
    { Icon: MapPin, label: 'Address', value: f?.address },
    {
      Icon: LocateFixed,
      label: f?.cached ? 'Last known coordinates' : 'Coordinates',
      value: f
        ? coords(f) + '   ±' + Math.ceil(f.accuracy) + ' m'
        : 'Location unavailable',
    },
    {
      Icon: MapPinned,
      label: 'GPS fix',
      value: f && new Date(f.time).toLocaleString(),
    },
    { Icon: Compass, label: 'Heading', value: p.heading },
    { Icon: CloudSun, label: 'Weather', value: f?.weather },
    {
      Icon: CalendarDays,
      label: 'Weather updated',
      value: f?.observed && new Date(f.observed).toLocaleString(),
    },
  ];
  return (
    <Page>
      {p.kind === 'video' ? (
        focused ? (
          <Video
            style={{
              height: 330,
              backgroundColor: '#061819',
              borderRadius: 18,
            }}
            source={source}
            controls
            paused
            resizeMode="contain"
            playInBackground={false}
            onError={() => Alert.alert('Cannot play this video')}
          />
        ) : null
      ) : (
        <Pressable
          onPress={() => open(true)}
          accessibilityLabel="Expand photo"
          style={{
            borderRadius: 20,
            overflow: 'hidden',
            backgroundColor: '#0c191c',
          }}
        >
          <Image resizeMode="contain" style={{ height: 330 }} source={source} />
          <View
            style={{
              position: 'absolute',
              right: 12,
              top: 12,
              backgroundColor: '#0008',
              borderRadius: 22,
              padding: 10,
            }}
          >
            <Expand size={18} color="white" />
          </View>
        </Pressable>
      )}
      <Modal
        visible={full}
        onRequestClose={() => open(false)}
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'black',
            paddingVertical: 54,
            alignItems: 'center',
          }}
        >
          <Image
            style={{ flex: 1, width: '100%' }}
            resizeMode="contain"
            source={source}
          />
          <IconButton dark label="Close" icon={X} on={() => open(false)} />
        </View>
      </Modal>
      {p.original && p.original !== p.final ? (
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#e3ecea',
            borderRadius: 15,
            padding: 4,
          }}
        >
          {['Stamped', 'Original'].map((x, i) => (
            <Pressable
              key={x}
              onPress={() => set(!!i)}
              style={{
                flex: 1,
                padding: 11,
                borderRadius: 12,
                backgroundColor: original === !!i ? 'white' : 'transparent',
              }}
            >
              <Text
                style={{
                  color: original === !!i ? green : ink,
                  fontWeight: '700',
                  textAlign: 'center',
                }}
              >
                {x}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Actions list={[p]} original={original} done={() => n.goBack()} />
      {p.kind !== 'video' && (
        <Button
          icon={Images}
          label="Save to gallery"
          on={() => saveToGallery(original ? p.original : p.final)}
        />
      )}
      <Section title="Capture details" icon={Camera} />
      <View style={a.card}>
        {rows
          .filter(row => row.value)
          .map(({ Icon, label, value }) => (
            <View key={label} style={[a.row, { gap: 14 }]}>
              <Icon size={20} color={green} />
              <View style={{ flex: 1 }}>
                <Text style={[a.muted, { fontSize: 12 }]}>{label}</Text>
                <Text selectable style={[a.text, { fontWeight: '600' }]}>
                  {value}
                </Text>
              </View>
            </View>
          ))}
        {f?.map && (
          <View style={{ alignItems: 'center' }}>
            <MapTile f={f} size={229} />
          </View>
        )}
      </View>
    </Page>
  );
}
export function History({ navigation: n }: any) {
  const all = useLocal(v => v.photos),
    [by, group] = useState('Date'),
    groups = new Map<string, Photo[]>();
  for (const p of all) {
    const f = p.fix,
      k =
        (by === 'Date'
          ? day(p.time)
          : by === 'City'
          ? f?.city
          : by === 'Place'
          ? f?.address
          : f && coords(f)) || 'Unavailable';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  return (
    <View style={a.page}>
      <FlatList
        style={a.page}
        contentContainerStyle={[a.pad, { gap: 12 }]}
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 4 }}>
            <Section title="Group captures by" icon={MapPinned} />
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: '#e3ecea',
                borderRadius: 15,
                padding: 4,
              }}
            >
              {['Date', 'City', 'Place', 'GPS'].map(k => (
                <Pressable
                  key={k}
                  onPress={() => group(k)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: by === k ? 'white' : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      textAlign: 'center',
                      fontWeight: '700',
                      color: by === k ? green : ink,
                    }}
                  >
                    {k}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        data={Array.from(groups)}
        keyExtractor={item => item[0]}
        ListEmptyComponent={
          <Empty
            icon={MapPinned}
            title="No history yet"
            hint="Capture a photo or video to start browsing your visits by place and date."
            action="Open camera"
            on={() => n.navigate('Camera')}
          />
        }
        renderItem={({ item: [k, list] }) => {
          const p = list[0];
          return (
            <Pressable
              style={[a.card, a.row, { padding: 12, gap: 12 }]}
              onPress={() =>
                list.length === 1
                  ? n.navigate('Details', { id: p.id })
                  : n.navigate('Gallery', { ids: list.map(item => item.id) })
              }
            >
              <View>
                {p.fix?.map ? (
                  <MapTile f={p.fix} size={76} />
                ) : (
                  <Thumbnail
                    item={p}
                    style={{ width: 76, height: 80, borderRadius: 13 }}
                  />
                )}
                <View
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    right: 4,
                    padding: 4,
                    borderRadius: 8,
                    backgroundColor: '#0d262ccf',
                  }}
                >
                  <Text
                    style={{ fontSize: 11, color: 'white', fontWeight: '700' }}
                  >
                    {list.length}
                  </Text>
                </View>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text
                  numberOfLines={2}
                  style={[a.text, { fontWeight: '800', fontSize: 16 }]}
                >
                  {k}
                </Text>
                <Text numberOfLines={2} style={[a.muted, { fontSize: 13 }]}>
                  {p.fix?.address ||
                    (p.fix ? coords(p.fix) : 'Location unavailable')}
                </Text>
                <Text style={{ color: green, fontSize: 12, fontWeight: '600' }}>
                  {new Date(p.time).toLocaleString()}
                </Text>
              </View>
              <ChevronRight color={green} size={18} />
            </Pressable>
          );
        }}
      />
      <Dock current="History" />
    </View>
  );
}
