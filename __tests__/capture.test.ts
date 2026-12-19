import { NativeModules, Platform } from 'react-native';
import { saveClip } from '../src/services/video/capture';
import { share } from '../src/services/pdf/PDFService';
import { save } from '../src/services/photo/PhotoComposer';
import { add, Settings } from '../src/store';
import { templates } from '../src/templates';
import type { PhotoFile } from 'react-native-vision-camera';
import FS from 'react-native-fs';
import { Skia } from '@shopify/react-native-skia';
import { report } from '../src/services/pdf/PDFService';
import { generatePDF } from 'react-native-html-to-pdf';
import Share from 'react-native-share';

jest.mock('../src/store', () => ({
  add: jest.fn(),
  root: '/library/',
  uri: (name: string) => 'file:///library/' + name,
}));
jest.mock('react-native-fs', () => ({
  moveFile: jest.fn(),
  unlink: jest.fn(async () => {}),
  writeFile: jest.fn(),
  readFile: jest.fn(async () => 'image'),
}));
jest.mock('react-native-share', () => ({ open: jest.fn() }));
jest.mock('react-native-html-to-pdf', () => ({
  generatePDF: jest.fn(async () => ({ filePath: '/tmp/report.pdf' })),
}));
jest.mock('@bam.tech/react-native-image-resizer', () => ({
  createResizedImage: jest.fn(async () => ({
    uri: 'file:///temp.jpg',
    path: '/temp.jpg',
  })),
}));
jest.mock('@shopify/react-native-skia', () => ({
  ClipOp: { Intersect: 1 },
  ImageFormat: { JPEG: 3, PNG: 4 },
  Skia: {
    Data: {
      fromBase64: jest.fn(() => ({})),
      fromURI: jest.fn(async () => ({})),
    },
    Image: {
      MakeImageFromEncoded: jest.fn(() => ({
        width: () => 4032,
        height: () => 3024,
      })),
    },
    Surface: {
      MakeOffscreen: jest.fn(() => ({
        getCanvas: () => ({
          save: jest.fn(),
          restore: jest.fn(),
          clipRect: jest.fn(),
          drawRRect: jest.fn(),
          drawImage: jest.fn(),
          clear: jest.fn(),
          drawRect: jest.fn(),
          drawCircle: jest.fn(),
          drawImageRect: jest.fn(),
        }),
        flush: jest.fn(),
        makeImageSnapshot: () => ({ encodeToBase64: () => 'rendered' }),
      })),
    },
    RRectXY: jest.fn(),
    Paint: () => ({
      setAntiAlias: jest.fn(),
      setColor: jest.fn(),
      setAlphaf: jest.fn(),
    }),
    XYWHRect: jest.fn(),
    Color: jest.fn(),
    ParagraphBuilder: {
      Make: () => ({
        pushStyle() {
          return this;
        },
        addText() {
          return this;
        },
        build: () => ({
          layout: jest.fn(),
          getLongestLine: () => 500,
          getHeight: () => 300,
          paint: jest.fn(),
        }),
      }),
    },
  },
}));
const file = { path: '/camera.jpg', width: 4032, height: 3024 } as PhotoFile;
const settings = {
  templates,
  active: 0,
  stamp: true,
  stamped: true,
  original: false,
  quality: 95,
  thumb: 360,
  showMap: true,
} as Settings;
const fix = {
  lat: 17,
  lon: 70,
  accuracy: 8,
  time: 100,
  address: '<Street>',
  map: 'file:///tile.png',
  credit: 'Map',
};
beforeEach(() => jest.clearAllMocks());
test('full-size surface, embedded map and metadata commit', async () => {
  const saved = await save(file, settings, 100, fix, 'NE 45°');
  expect(saved.warning).toBe(false);
  expect(Skia.Data.fromBase64).toHaveBeenCalledTimes(1);
  expect(Skia.Surface.MakeOffscreen).toHaveBeenCalledWith(4032, 3024);
  expect(Skia.Data.fromURI).toHaveBeenCalledWith(fix.map);
  expect(FS.writeFile).toHaveBeenCalledWith(
    '/library/100.jpg',
    'rendered',
    'base64',
  );
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({
      time: 100,
      fix,
      original: '',
      heading: 'NE 45°',
      final: '100.jpg',
    }),
  );
});
test('allocation failure preserves original even with originals off', async () => {
  (Skia.Surface.MakeOffscreen as jest.Mock).mockReturnValueOnce(null);
  expect((await save(file, settings, 100)).warning).toBe(true);
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({
      original: '100-original.jpg',
      final: '100-original.jpg',
    }),
  );
  expect(FS.unlink).not.toHaveBeenCalledWith('/library/100-original.jpg');
});
test('failed move cannot publish a phantom photo', async () => {
  (FS.moveFile as jest.Mock).mockRejectedValueOnce(Error('storage full'));
  await expect(save(file, settings, 100)).rejects.toThrow('storage full');
  expect(add).not.toHaveBeenCalled();
});
test('multi-photo PDF escapes input and shares one report', async () => {
  await save(file, settings, 100, fix);
  const p = (add as jest.Mock).mock.calls[0][0];
  await report([p, p], 'A & B');
  const html = (generatePDF as jest.Mock).mock.calls[0][0].html;
  expect(html).toContain('A &amp; B');
  expect(html).toContain('&lt;Street&gt;');
  expect(html.match(/<section>/g)).toHaveLength(2);
  expect(Share.open).toHaveBeenCalledWith(
    expect.objectContaining({ url: 'file:///tmp/report.pdf' }),
  );
});

const movie = {
  path: '/camera.mp4',
  duration: 5,
} as import('react-native-vision-camera').VideoFile;
const nativeStamp = {
  dimensions: jest.fn(async () => ({ width: 720, height: 1280 })),
  exportClip: jest.fn(async () => true),
};
test('video uses the photo template and shares the stamped MP4 by default', async () => {
  NativeModules.VideoStamp = nativeStamp;
  const result = await saveClip(
    movie,
    Promise.resolve(''),
    { ...settings, showWeather: true, original: true },
    { time: 120, fix: { ...fix, weather: 'Cloudy' }, hasAudio: true },
  );
  expect(result.warning).toBe(false);
  expect(Skia.Data.fromBase64).toHaveBeenCalledTimes(1);
  expect(nativeStamp.exportClip).toHaveBeenCalledWith(
    '/library/120-original.mp4',
    expect.stringContaining('120-stamp.png'),
    '/library/120.mp4',
  );
  const clip = (add as jest.Mock).mock.calls[1][0];
  expect(clip.lines).toEqual(expect.arrayContaining(['<Street>', 'Cloudy']));
  expect(clip.original).toBe('120-original.mp4');
  await share([clip]);
  expect(Share.open).toHaveBeenCalledWith(
    expect.objectContaining({
      url: 'file:///library/120.mp4',
      type: 'video/mp4',
    }),
  );
});
test('failed export retains the original and removes partial MP4', async () => {
  NativeModules.VideoStamp = nativeStamp;
  nativeStamp.exportClip.mockRejectedValueOnce(Error('encoder'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    expect(
      (await saveClip(movie, Promise.resolve(''), settings, { time: 130 }))
        .warning,
    ).toBe(true);
    expect(add).toHaveBeenCalledTimes(1);
    expect(FS.unlink).toHaveBeenCalledWith('/library/130.mp4');
    expect(FS.unlink).not.toHaveBeenCalledWith('/library/130-original.mp4');
  } finally {
    warn.mockRestore();
  }
});
test('stamp off keeps a single original without encoding', async () => {
  await saveClip(
    movie,
    Promise.resolve(''),
    { ...settings, stamp: false },
    { time: 140 },
  );
  expect(nativeStamp.exportClip).not.toHaveBeenCalled();
  expect(add).toHaveBeenCalledWith(
    expect.objectContaining({ final: '140-original.mp4', videoStamped: false }),
  );
});

test('Android passes real paths, chosen originals and MIME types to the system chooser', async () => {
  const os = Platform.OS;
  const send = jest.fn();
  NativeModules.MediaExport = { share: send };
  Object.assign(Platform, { OS: 'android' });
  try {
    await save(file, { ...settings, original: true }, 110, fix);
    const photo = (add as jest.Mock).mock.calls[0][0];
    await share([photo]);
    expect(send).toHaveBeenCalledWith(['/library/110.jpg'], 'image/jpeg');
    await share([photo], true);
    expect(send).toHaveBeenCalledWith(
      ['/library/110-original.jpg'],
      'image/jpeg',
    );
    await share([photo, { ...photo, final: '112.jpg' }]);
    expect(send).toHaveBeenCalledWith(
      ['/library/110.jpg', '/library/112.jpg'],
      'image/jpeg',
    );
    await report([photo], 'Report');
    expect(send).toHaveBeenCalledWith(['/tmp/report.pdf'], 'application/pdf');
  } finally {
    Object.assign(Platform, { OS: os });
    delete NativeModules.MediaExport;
  }
});
