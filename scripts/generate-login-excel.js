const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function uint32LE(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value, 0);
  return buffer;
}

function uint16LE(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

function createZip(entries) {
  const files = [];
  let offset = 0;
  const centralDirectory = [];

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const compressed = zlib.deflateSync(entry.data);
    const crc = crc32(entry.data);
    const localHeader = Buffer.concat([
      Buffer.from('504b0304', 'hex'),
      uint16LE(20), // version needed to extract
      uint16LE(0), // flags
      uint16LE(8), // compression method: deflate
      uint16LE(0), // mtime
      uint16LE(0), // mdate
      uint32LE(crc),
      uint32LE(compressed.length),
      uint32LE(entry.data.length),
      uint16LE(nameBuf.length),
      uint16LE(0),
      nameBuf,
      compressed,
    ]);
    files.push(localHeader);

    const centralHeader = Buffer.concat([
      Buffer.from('504b0102', 'hex'),
      uint16LE(20), // version made by
      uint16LE(20), // version needed to extract
      uint16LE(0),
      uint16LE(8),
      uint16LE(0),
      uint16LE(0),
      uint16LE(0),
      uint32LE(crc),
      uint32LE(compressed.length),
      uint32LE(entry.data.length),
      uint16LE(nameBuf.length),
      uint16LE(0),
      uint16LE(0),
      uint16LE(0),
      uint16LE(0),
      uint32LE(0),
      uint32LE(0),
      uint32LE(offset),
      nameBuf,
    ]);
    centralDirectory.push(centralHeader);
    offset += localHeader.length;
  }

  const centralSize = centralDirectory.reduce((sum, buf) => sum + buf.length, 0);
  const centralOffset = offset;
  const endRecord = Buffer.concat([
    Buffer.from('504b0506', 'hex'),
    uint16LE(entries.length),
    uint16LE(entries.length),
    uint32LE(centralSize),
    uint32LE(centralOffset),
    uint16LE(0),
  ]);

  return Buffer.concat([...files, ...centralDirectory, endRecord]);
}

function randomEmail() {
  const name = Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
  const domain = ['example.com', 'mail.com', 'test.org', 'demo.net'][Math.floor(Math.random() * 4)];
  return `${name}@${domain}`;
}

function randomPassword() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const rows = Array.from({ length: 10 }, (_, i) => ({
  name: `User ${i + 1}`,
  email: randomEmail(),
  password: randomPassword(),
}))

const worksheetRows = [
  ['Name', 'Email', 'Password'],
  ...rows.map((row) => [row.name, row.email, row.password]),
];

const sheetData = worksheetRows.map((row, idx) => {
  const r = idx + 1;
  const cells = row.map((value, colIndex) => {
    const cellRef = `${String.fromCharCode(65 + colIndex)}${r}`;
    return `      <c r="${cellRef}" t="inlineStr"><is><t>${value}</t></is></c>`;
  }).join('\n');
  return `    <row r="${r}">\n${cells}\n    </row>`;
}).join('\n');

const worksheet = `<?xml version="1.0" encoding="UTF-8"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">\n  <sheetData>\n${sheetData}\n  </sheetData>\n</worksheet>`;

const workbook = `<?xml version="1.0" encoding="UTF-8"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">\n  <sheets>\n    <sheet name="Users" sheetId="1" r:id="rId1"/>\n  </sheets>\n</workbook>`;

const contentTypes = `<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n  <Default Extension="xml" ContentType="application/xml"/>\n  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>\n  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>\n</Types>`;

const rels = `<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>\n</Relationships>`;

const workbookRels = `<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>\n</Relationships>`;

const entries = [
  { name: '[Content_Types].xml', data: Buffer.from(contentTypes, 'utf8') },
  { name: '_rels/.rels', data: Buffer.from(rels, 'utf8') },
  { name: 'xl/workbook.xml', data: Buffer.from(workbook, 'utf8') },
  { name: 'xl/_rels/workbook.xml.rels', data: Buffer.from(workbookRels, 'utf8') },
  { name: 'xl/worksheets/sheet1.xml', data: Buffer.from(worksheet, 'utf8') },
];

const zipBuffer = createZip(entries);
fs.writeFileSync(path.join(__dirname, '..', 'src', 'user-logins.xlsx'), zipBuffer);
console.log('Created src/user-logins.xlsx with 10 random login records.');
