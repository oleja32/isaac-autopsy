// Parser for The Binding of Isaac persistent save files
// (rep+persistentgamedataN.dat / rep_persistentgamedataN.dat).
// Layout: 16-byte magic "ISAACNGSAVE..R  ", 4-byte checksum, then chunks:
//   u32 type, u32 length, u32 count, count * elemSize bytes
// Chunk 11 (bestiary) holds `count` sections: u32 id, u32 len, (len/4) * {u32 key, u32 value}
// where key = type << 20 | variant << 8 | subtype.
// Bestiary section ids: 1 encountered, 2 killed, 3 hits taken, 4 deaths caused.
const ISAAC_CHUNK_SIZES = { 1: 1, 2: 4, 3: 4, 4: 1, 5: 1, 6: 1, 7: 1, 8: 4, 9: 4, 10: 1 };

function parseIsaacSave(buf) {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const magic = String.fromCharCode(...u8.slice(0, 16));
  const m = /^ISAACNGSAVE(\d\d)R/.exec(magic);
  if (!m) throw new Error('This file is not an Isaac save. Pick a file named persistentgamedata, for example rep+persistentgamedata1.dat.');
  const version = parseInt(m[1], 10);
  if (version < 9) throw new Error('This save is from Afterbirth+ or older. Only Repentance and Repentance+ saves have a Bestiary.');
  const u32 = (p) => dv.getUint32(p, true);
  const out = { version, achievements: null, counters: null, items: null, challenges: null, bestiary: null };
  let p = 0x14;
  while (p + 12 <= u8.length) {
    const type = u32(p), count = u32(p + 8);
    if (type === 11) {
      let q = p + 12;
      const sections = {};
      for (let s = 0; s < count && q + 8 <= u8.length; s++) {
        const id = u32(q), n = u32(q + 4) / 4;
        q += 8;
        const map = new Map();
        for (let i = 0; i < n && q + 8 <= u8.length; i++, q += 8) {
          const key = u32(q);
          map.set(`${key >>> 20}.${(key >>> 8) & 0xfff}.${key & 0xff}`, u32(q + 4));
        }
        sections[id] = map;
      }
      out.bestiary = sections;
      break; // nothing after the bestiary is needed
    }
    const size = ISAAC_CHUNK_SIZES[type];
    if (!size) break;
    const start = p + 12, end = start + count * size;
    if (end > u8.length) throw new Error('The save file looks cut off. Copy it again while the game is closed.');
    if (size === 1) {
      const arr = Array.from(u8.slice(start, end));
      if (type === 1) out.achievements = arr;
      else if (type === 4) out.items = arr;
      else if (type === 7) out.challenges = arr;
    } else if (type === 2) {
      out.counters = Array.from({ length: count }, (_, i) => u32(start + i * 4));
    }
    p = end;
  }
  if (!out.counters) throw new Error('Could not read the stats section of this save.');
  return out;
}

if (typeof module !== 'undefined') module.exports = { parseIsaacSave };
