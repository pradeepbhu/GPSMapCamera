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
    [busy, wait] = useState(false);
  if (!list.length) return null;
  return (
    <View style={{ gap: 9 }}>
      {features.pdfExport && (
        <Input label="Report title" value={title} on={set} />
      )}
      <View style={a.row}>
        <Button
          label={'Share · ' + list.length}
          on={() => attempt(() => share(list, original))}
        />
        {features.pdfExport && (
          <Button
            active
            label={busy ? 'Preparing…' : 'Export PDF'}
            on={() => {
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
          label="Delete"
          on={() =>
            Alert.alert(
              'Delete ' + list.length + ' photos?',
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
  const w = (useWindowDimensions().width - 44) / 3;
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
  return (
    <FlatList
      style={a.page}
      contentContainerStyle={a.pad}
      data={data}
      keyExtractor={p => p.id}
      numColumns={3}
      columnWrapperStyle={{ gap: 4 }}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Text style={a.title}>{data.length} photos</Text>
          <View style={a.row}>
            <Button label="Filter" active={filters} on={() => show(!filters)} />
            <Button label={asc ? 'Oldest' : 'Newest'} on={() => sort(!asc)} />
            <Button
              label={ids.length ? 'Clear' : 'Select all'}
              on={() => select(ids.length ? [] : data.map(p => p.id))}
            />
          </View>
          {filters && (
            <>
              <Input
                label="Search location or coordinates"
                value={query}
                on={q}
              />
              <Input label="From YYYY-MM-DD" value={from} on={start} />
              <Input label="Through YYYY-MM-DD" value={to} on={end} />
            </>
          )}
          <Text style={a.muted}>
            Hold a photo to select multiple. Select all to export filtered
            results.
          </Text>
          <Actions list={selected} done={() => select([])} />
          <AdSlot gallery />
        </View>
      }
      ListEmptyComponent={<Text style={a.text}>No photos here yet.</Text>}
      renderItem={({ item: p }) => (
        <Pressable
          onLongPress={() => toggle(p.id)}
          onPress={() =>
            ids.length ? toggle(p.id) : n.navigate('Details', { id: p.id })
          }
        >
          <Image
            source={{ uri: uri(p.thumb) }}
            style={{
              width: w,
              height: w,
              borderRadius: 12,
              borderWidth: ids.includes(p.id) ? 5 : 0,
              borderColor: green,
            }}
          />
        </Pressable>
      )}
    />
  );
}
export function Detail({ navigation: n, route }: any) {
  const p = useLocal(v => v.photos.find(v => v.id === route.params.id)),
    [original, set] = useState(false),
    [full, open] = useState(false);
  if (!p) return null;
  const source = { uri: uri(original ? p.original : p.final) };
  return (
    <Page>
      <Pressable onPress={() => open(true)}>
        <Image
          resizeMode="contain"
          style={{ height: 350, borderRadius: 16, backgroundColor: ink }}
          source={source}
        />
      </Pressable>
      <Modal visible={full} onRequestClose={() => open(false)}>
        <View
          style={{ flex: 1, backgroundColor: 'black', paddingVertical: 48 }}
        >
          <Image style={{ flex: 1 }} resizeMode="contain" source={source} />
          <Button label="Close" on={() => open(false)} />
        </View>
      </Modal>
      {p.original && p.original !== p.final ? (
        <Button
          label={original ? 'View stamp' : 'View original'}
          on={() => set(!original)}
        />
      ) : null}
      <View style={a.card}>
        <Text style={a.text}>{details(p)}</Text>
        {p.fix?.map && <MapTile f={p.fix} size={210} />}
      </View>
      <Actions list={[p]} original={original} done={() => n.goBack()} />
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
    <FlatList
      style={a.page}
      contentContainerStyle={a.pad}
      ListHeaderComponent={
        <View style={a.row}>
          {['Date', 'City', 'Place', 'GPS'].map(k => (
            <Button key={k} label={k} active={by === k} on={() => group(k)} />
          ))}
        </View>
      }
      data={Array.from(groups)}
      keyExtractor={item => item[0]}
      ListEmptyComponent={
        <Text style={a.text}>Your first photo will appear here.</Text>
      }
      renderItem={({ item: [k, list] }) => (
        <Pressable
          style={[a.card, a.row]}
          onPress={() =>
            list.length === 1
              ? n.navigate('Details', { id: list[0].id })
              : n.navigate('Gallery', { ids: list.map(p => p.id) })
          }
        >
          <MapTile f={list[0].fix} />
          <View style={{ flex: 1 }}>
            <Text style={[a.text, { fontWeight: '800' }]}>
              {k} · {list.length}
            </Text>
            <Text style={a.muted}>
              {list[0].fix?.address}
              {'\n'}
              {new Date(list[0].time).toLocaleString()}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}
