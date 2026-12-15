// usage: node topng.cjs <dir> -> every NN.raw in dir to NN.png (prints the size)
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const dir = process.argv[2];
(async () => {
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".raw")).sort()) {
    const i = await sharp(path.join(dir, f)).png().toFile(path.join(dir, f.replace(".raw", ".png")));
    console.log(f, i.width, i.height);
  }
})();
