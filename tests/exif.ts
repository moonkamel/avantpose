/** Ajoute à un JPEG les informations qu'écrit un téléphone. */
export function avecExif(jpeg: Buffer, { lon, lat, direction, focale }: { lon: number; lat: number; direction: number; focale: number }): Buffer {
  const u16 = (n: number) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; }, u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; }, frac = (n: number) => Buffer.concat([u32(Math.round(n * 1e6)), u32(1e6)]);
  const champ = (cle: number, type: number, n: number, v: Buffer) => Buffer.concat([u16(cle), u16(type), u32(n), Buffer.concat([v, Buffer.alloc(4)]).subarray(0, 4)]), table = (c: Buffer[]) => Buffer.concat([u16(c.length), ...c, u32(0)]);
  const dms = (x: number) => { const a = Math.abs(x), d = Math.floor(a), m = Math.floor((a - d) * 60); return Buffer.concat([frac(d), frac(m), frac(((a - d) * 60 - m) * 60)]); };
  const T0 = 8 + 2 + 24 + 4, T1 = T0 + 2 + 12 + 4, T2 = T1 + 2 + 72 + 4;
  const tiff = Buffer.concat([Buffer.from('MM\0*', 'latin1'), u32(8), table([champ(0x8769, 4, 1, u32(T0)), champ(0x8825, 4, 1, u32(T1))]), table([champ(0xa405, 3, 1, u16(focale))]),
    table([champ(1, 2, 2, Buffer.from('N\0')), champ(2, 5, 3, u32(T2)), champ(3, 2, 2, Buffer.from(lon < 0 ? 'W\0' : 'E\0')), champ(4, 5, 3, u32(T2 + 24)), champ(16, 2, 2, Buffer.from('T\0')), champ(17, 5, 1, u32(T2 + 48))]), dms(lat), dms(lon), frac(direction)]);
  const corps = Buffer.concat([Buffer.from('Exif\0\0'), tiff]); return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1]), u16(corps.length + 2), corps, jpeg.subarray(2)]);
}
