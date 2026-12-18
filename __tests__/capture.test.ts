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
  ImageFormat: { JPEG: 3 },
  Skia: {
    Data: { fromURI: jest.fn(async () => ({})) },
    Image: {
      MakeImageFromEncoded: jest.fn(() => ({
        width: () => 4032,
        height: () => 3024,
      })),
    },
    Surface: {
      MakeOffscreen: jest.fn(() => ({
        getCanvas: () => ({
          drawImage: jest.fn(),
          drawRect: jest.fn(),
          drawCircle: jest.fn(),
          drawImageRect: jest.fn(),
        }),
        flush: jest.fn(),
        makeImageSnapshot: () => ({ encodeToBase64: () => 'rendered' }),
      })),
    },
    Paint: () => ({ setColor: jest.fn(), setAlphaf: jest.fn() }),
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
