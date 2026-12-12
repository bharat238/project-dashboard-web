import sharp from "sharp";
import fs from "fs";

fs.mkdirSync("public/icons", { recursive: true });
const jobs = [
  ["public/icon.svg", 192, "icon-192.png"],
  ["public/icon.svg", 512, "icon-512.png"],
  ["public/icon-maskable.svg", 512, "maskable-512.png"],
  ["public/icon-maskable.svg", 180, "apple-touch-icon.png"],
];
for (const [src, size, out] of jobs) {
  await sharp(src, { density: 384 }).resize(size, size).png().toFile(`public/icons/${out}`);
  console.log("made", out);
}
