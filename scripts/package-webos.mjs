import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const rootDir = path.resolve(import.meta.dirname, "..");
const outDir = path.join(rootDir, "dist-webos");
const ipkPath = path.join(outDir, "com.cinevault.tv_1.0.0_all.ipk");

function patchTarMtimes(gzBuffer, unixSeconds) {
  const tar = Buffer.from(zlib.gunzipSync(gzBuffer));
  const mtimeOctal = unixSeconds.toString(8).padStart(11, "0") + "\0";

  let offset = 0;
  while (offset + 512 <= tar.length) {
    const hdr = tar.subarray(offset, offset + 512);
    if (hdr.every((b) => b === 0)) break;

    const sizeStr = hdr.subarray(124, 136).toString("ascii").replace(/\0.*$/, "").trim();
    const size = parseInt(sizeStr || "0", 8);

    // Write current mtime (bytes 136..147)
    Buffer.from(mtimeOctal, "ascii").copy(hdr, 136);

    // Recompute tar header checksum (bytes 148..155 treated as spaces)
    hdr.fill(0x20, 148, 156);
    let sum = 0;
    for (let i = 0; i < 512; i++) {
      sum += hdr[i];
    }
    const chkStr = sum.toString(8).padStart(6, "0") + "\0 ";
    Buffer.from(chkStr, "ascii").copy(hdr, 148);

    offset += 512 + Math.ceil(size / 512) * 512;
  }

  return zlib.gzipSync(tar);
}

function buildArArchive(entries) {
  const chunks = [Buffer.from("!<arch>\n", "ascii")];
  for (const entry of entries) {
    const nameField = entry.name.padEnd(16, " ").slice(0, 16);
    const mtimeField = String(entry.mtime).padEnd(12, " ").slice(0, 12);
    const uidField = "0".padEnd(6, " ");
    const gidField = "0".padEnd(6, " ");
    const modeField = "100644".padEnd(8, " ");
    const sizeField = String(entry.data.length).padEnd(10, " ").slice(0, 10);
    const header = Buffer.from(
      `${nameField}${mtimeField}${uidField}${gidField}${modeField}${sizeField}\`\n`,
      "ascii",
    );
    chunks.push(header, entry.data);
    if (entry.data.length % 2 === 1) {
      chunks.push(Buffer.from("\n", "ascii"));
    }
  }
  return Buffer.concat(chunks);
}

console.log("Packaging webOS app via ares-package...");
execSync("npx -y -p @webosose/ares-cli ares-package webos -o dist-webos", {
  cwd: rootDir,
  stdio: "inherit",
});

const rawIpk = fs.readFileSync(ipkPath);
const nowSec = Math.floor(Date.now() / 1000);
const arEntries = [];

let off = 8;
while (off + 60 <= rawIpk.length) {
  const hdr = rawIpk.subarray(off, off + 60).toString("ascii");
  const name = hdr.slice(0, 16).trim();
  const size = parseInt(hdr.slice(48, 58).trim(), 10);
  let data = rawIpk.subarray(off + 60, off + 60 + size);
  if (name.includes("tar.gz")) {
    data = patchTarMtimes(data, nowSec);
  }
  arEntries.push({ name, mtime: nowSec, data });
  off += 60 + size + (size % 2);
}

const fixedIpk = buildArArchive(arEntries);
fs.writeFileSync(ipkPath, fixedIpk);
console.log(`Updated ${ipkPath} with timestamp ${new Date(nowSec * 1000).toISOString()}`);
