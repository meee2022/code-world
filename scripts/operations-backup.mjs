// Windows task, runs as the signed-in owner. No passwords in the task arguments.
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { pipeline } from "node:stream/promises";
import { Writable } from "node:stream";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { open } from "node:fs/promises";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const folder = join(process.env.LOCALAPPDATA, "CodeWorld", "Backups");
mkdirSync(folder, { recursive: true });
const options = {
  windowsHide: true,
  stdio: ["pipe", "pipe", "pipe"],
  timeout: 1800000,
};
const convex = (...args) =>
  execFileSync(
    process.execPath,
    ["node_modules/convex/bin/main.js", ...args],
    options,
  );
function protect(bytes, unwrap = false) {
  const command = `Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String([Console]::In.ReadToEnd()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${unwrap ? "Unprotect" : "Protect"}($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))`;
  return Buffer.from(
    execFileSync(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", command],
      { ...options, input: bytes.toString("base64") },
    )
      .toString()
      .trim(),
    "base64",
  );
}
async function hashStream(stream) {
  const hash = createHash("sha256");
  await pipeline(
    stream,
    new Writable({
      write(chunk, _, cb) {
        hash.update(chunk);
        cb();
      },
    }),
  );
  return hash.digest("hex");
}
async function readArchive(file, out) {
  const fd = await open(file, "r");
  const size = statSync(file).size;
  const header = Buffer.alloc(4096),
    tag = Buffer.alloc(16);
  try {
    await fd.read(header, 0, 4096, 0);
    await fd.read(tag, 0, 16, size - 16);
  } finally {
    await fd.close();
  }
  const { key, iv } = JSON.parse(header.toString().trim());
  const decipher = createDecipheriv(
    "aes-256-gcm",
    protect(Buffer.from(key, "base64"), true),
    Buffer.from(iv, "base64"),
  );
  decipher.setAuthTag(tag);
  const input = createReadStream(file, { start: 4096, end: size - 17 });
  if (!out) return hashStream(input.compose(decipher));
  if (existsSync(out)) throw Error("Choose a new destination");
  const temp = out + "." + randomBytes(6).toString("hex") + ".part";
  try {
    await pipeline(input, decipher, createWriteStream(temp, { flags: "wx" }));
    renameSync(temp, out);
  } finally {
    rmSync(temp, { force: true });
  }
}
async function save(source, dest) {
  const key = randomBytes(32),
    iv = randomBytes(12);
  const header = Buffer.alloc(4096, 32);
  header.write(
    JSON.stringify({
      key: protect(key).toString("base64"),
      iv: iv.toString("base64"),
    }),
  );
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const temp = dest + ".part";
  try {
    writeFileSync(temp, header, { flag: "wx" });
    await pipeline(
      createReadStream(source),
      cipher,
      createWriteStream(temp, { flags: "a" }),
    );
    writeFileSync(temp, cipher.getAuthTag(), { flag: "a" });
    if (
      (await hashStream(createReadStream(source))) !== (await readArchive(temp))
    )
      throw Error("Verification failed");
    renameSync(temp, dest);
  } finally {
    rmSync(temp, { force: true });
  }
}
function report(type, subject, ok, detail) {
  convex("run", "ops:log", JSON.stringify({ type, subject, ok, detail }));
}
async function snapshot(alias) {
  const name = alias || "convex";
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dest = join(folder, name + "-" + stamp + ".cwb");
  const tmp = dest + (alias ? ".tar" : ".zip");
  const type = alias ? "server" : "backup";
  try {
    if (alias) {
      const fd = await open(tmp, "wx");
      try {
        execFileSync(
          "ssh.exe",
          [
            "-o",
            "BatchMode=yes",
            "-o",
            "StrictHostKeyChecking=yes",
            alias,
            "codeworld-backup",
          ],
          { ...options, stdio: ["ignore", fd.fd, "pipe"] },
        );
      } finally {
        await fd.close();
      }
    } else convex("export", "--include-file-storage", "--path", tmp);
    const members = execFileSync("tar.exe", ["-tf", tmp], {
      ...options,
      maxBuffer: 32 * 1024 * 1024,
    }).toString();
    if (!members.trim() || (!alias && !members.includes("documents.jsonl")))
      throw Error("Invalid archive");
    await save(tmp, dest);
  } catch {
    report(type, name, false, "Backup failed");
    throw Error("Backup failed for " + name);
  } finally {
    rmSync(tmp, { force: true });
  }
  const bytes = statSync(dest).size;
  console.log(name, "verified", bytes);
  report(
    type,
    name,
    true,
    stamp + " · " + (bytes / 1048576).toFixed(2) + " MB",
  );
}
if (process.argv[2] === "restore" && process.argv.length === 5) {
  await readArchive(resolve(process.argv[3]), resolve(process.argv[4]));
} else if (process.argv.length === 2) {
  if (
    !readFileSync(".env.local", "utf8").includes(
      "CONVEX_DEPLOYMENT=dev:compassionate-fly-938",
    )
  )
    throw Error("Check deployment");
  const config = ".private/backup-hosts.json";
  const aliases = existsSync(config)
    ? JSON.parse(readFileSync(config, "utf8"))
    : [];
  if (
    !Array.isArray(aliases) ||
    !aliases.every(
      (v) => typeof v === "string" && /^[a-z][a-z0-9-]{0,60}$/.test(v),
    )
  )
    throw Error("Invalid SSH aliases");
  for (const alias of [null, ...new Set(aliases)]) {
    try {
      await snapshot(alias);
    } catch {
      console.error("Backup or report failed:", alias || "convex");
      process.exitCode = 1;
    }
  }
} else throw Error("Use no arguments, or restore INPUT.cwb OUTPUT.zip");
