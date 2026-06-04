const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

let initSqlJs;
try {
    initSqlJs = require("sql.js");
} catch (error) {
    console.error("Missing dependency: sql.js");
    console.error("Run: npm install");
    process.exit(1);
}

const HOST = process.env.HOST || "127.0.0.1";
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const ROOT = __dirname;
const DEFAULT_DATA_DIR = path.join(os.homedir(), "Documents", "GradingAppData");
const DATA_DIR = process.env.GRADING_DATA_DIR || DEFAULT_DATA_DIR;
const DB_FILE = path.join(DATA_DIR, "grading-app.sqlite");
const BACKUP_DIR = path.join(DATA_DIR, "backups");
const AUTO_BACKUP_DIR = path.join(BACKUP_DIR, "auto");
const DAILY_BACKUP_DIR = path.join(BACKUP_DIR, "daily");
const MONTHLY_BACKUP_DIR = path.join(BACKUP_DIR, "monthly");
const MANUAL_BACKUP_DIR = path.join(BACKUP_DIR, "manual");

const BACKUP_RULES = {
    autoLimit: 100,
    dailyLimit: 30,
    monthlyLimit: 12,
    manualLimit: 0,
};

const DEFAULT_DATA = { schools: [], records: {} };
const DEFAULT_SETTINGS = {};

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".xml": "application/xml; charset=utf-8",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

let SQL = null;
let db = null;

function ensureDirectories() {
    [DATA_DIR, BACKUP_DIR, AUTO_BACKUP_DIR, DAILY_BACKUP_DIR, MONTHLY_BACKUP_DIR, MANUAL_BACKUP_DIR].forEach((dir) => {
        fs.mkdirSync(dir, { recursive: true });
    });
}

function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
}

function safeParseJson(raw, fallback) {
    try {
        if (!raw || !String(raw).trim()) return cloneJson(fallback);
        return JSON.parse(raw);
    } catch {
        return cloneJson(fallback);
    }
}

function initializeSchema() {
    db.run(`
        CREATE TABLE IF NOT EXISTS app_state (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS trash_items (
            trash_id TEXT PRIMARY KEY,
            deleted_at TEXT NOT NULL,
            item_json TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_trash_items_deleted_at ON trash_items(deleted_at DESC);
    `);

    if (!getStateValue("data", null)) setStateValue("data", DEFAULT_DATA);
    if (!getStateValue("settings", null)) setStateValue("settings", DEFAULT_SETTINGS);
}

async function loadDatabase() {
    ensureDirectories();
    const wasmPath = path.join(ROOT, "node_modules", "sql.js", "dist", "sql-wasm.wasm");
    SQL = await initSqlJs({ locateFile: (file) => (file === "sql-wasm.wasm" ? wasmPath : file) });

    if (fs.existsSync(DB_FILE)) {
        const buffer = fs.readFileSync(DB_FILE);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    initializeSchema();
    saveDatabaseToDisk();
}

function reloadDatabaseFromDisk() {
    if (db) db.close();
    const buffer = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE) : null;
    db = buffer ? new SQL.Database(buffer) : new SQL.Database();
    initializeSchema();
    saveDatabaseToDisk();
}

function saveDatabaseToDisk() {
    ensureDirectories();
    const bytes = db.export();
    const tempPath = `${DB_FILE}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tempPath, Buffer.from(bytes));
    fs.renameSync(tempPath, DB_FILE);
}

function getStateValue(key, fallback) {
    const stmt = db.prepare("SELECT value FROM app_state WHERE key = ? LIMIT 1");
    try {
        stmt.bind([key]);
        if (stmt.step()) {
            return safeParseJson(stmt.getAsObject().value, fallback);
        }
        return fallback === null ? null : cloneJson(fallback);
    } finally {
        stmt.free();
    }
}

function setStateValue(key, value) {
    const now = new Date().toISOString();
    const text = JSON.stringify(value ?? null);
    db.run(
        "INSERT INTO app_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        [key, text, now]
    );
}

function deleteStateValue(key) {
    db.run("DELETE FROM app_state WHERE key = ?", [key]);
}

function nowStamp() {
    return new Date().toISOString().replace(/[:.]/g, "-");
}

function dateStamp() {
    return new Date().toISOString().slice(0, 10);
}

function monthStamp() {
    return new Date().toISOString().slice(0, 7);
}

function createBackup(type = "auto", reason = "auto backup") {
    ensureDirectories();
    saveDatabaseToDisk();

    const targetDir =
        type === "daily" ? DAILY_BACKUP_DIR :
        type === "monthly" ? MONTHLY_BACKUP_DIR :
        type === "manual" ? MANUAL_BACKUP_DIR :
        AUTO_BACKUP_DIR;

    const name =
        type === "daily" ? `grading-app-${dateStamp()}.sqlite` :
        type === "monthly" ? `grading-app-${monthStamp()}.sqlite` :
        `grading-app-${nowStamp()}.sqlite`;

    const targetPath = path.join(targetDir, name);
    if ((type === "daily" || type === "monthly") && fs.existsSync(targetPath)) return targetPath;

    fs.copyFileSync(DB_FILE, targetPath);
    const metaPath = `${targetPath}.meta.json`;
    fs.writeFileSync(metaPath, JSON.stringify({ createdAt: new Date().toISOString(), reason, type }, null, 2), "utf8");
    pruneBackups(targetDir, type);
    return targetPath;
}

function pruneBackups(dir, type) {
    const limit =
        type === "daily" ? BACKUP_RULES.dailyLimit :
        type === "monthly" ? BACKUP_RULES.monthlyLimit :
        type === "manual" ? BACKUP_RULES.manualLimit :
        BACKUP_RULES.autoLimit;

    if (!limit || limit < 1) return;

    const files = fs.readdirSync(dir)
        .filter((name) => name.endsWith(".sqlite"))
        .map((name) => {
            const fullPath = path.join(dir, name);
            return { name, fullPath, mtime: fs.statSync(fullPath).mtimeMs };
        })
        .sort((a, b) => b.mtime - a.mtime);

    files.slice(limit).forEach((file) => {
        try {
            fs.unlinkSync(file.fullPath);
            const metaPath = `${file.fullPath}.meta.json`;
            if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
        } catch (error) {
            console.error(error.message);
        }
    });
}

function createScheduledBackups() {
    createBackup("daily", "daily backup");
    createBackup("monthly", "monthly backup");
}

function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(body),
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end(body);
}

function sendText(res, statusCode, data, contentType = "text/plain; charset=utf-8") {
    res.writeHead(statusCode, {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end(data);
}

function resolveSafePath(urlPath) {
    const decoded = decodeURIComponent(urlPath.split("?")[0]);
    const normalized = decoded === "/" ? "/index.html" : decoded;
    const absolutePath = path.normalize(path.join(ROOT, normalized));
    if (!absolutePath.startsWith(ROOT)) return null;
    return absolutePath;
}

function readRequestBody(req, maxBytes = 50 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on("data", (chunk) => {
            total += chunk.length;
            if (total > maxBytes) {
                reject(new Error("Payload too large"));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            const raw = Buffer.concat(chunks).toString("utf8");
            if (!raw.trim()) return resolve({});
            try { resolve(JSON.parse(raw)); }
            catch { reject(new Error("Invalid JSON body")); }
        });
        req.on("error", reject);
    });
}

function listBackupsInDir(dir, type) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
        .filter((name) => name.endsWith(".sqlite"))
        .map((name) => {
            const fullPath = path.join(dir, name);
            const stat = fs.statSync(fullPath);
            const meta = safeParseJson(fs.existsSync(`${fullPath}.meta.json`) ? fs.readFileSync(`${fullPath}.meta.json`, "utf8") : "", {});
            const relPath = path.relative(BACKUP_DIR, fullPath).replace(/\\/g, "/");
            return {
                id: relPath,
                type,
                name,
                createdAt: meta.createdAt || stat.mtime.toISOString(),
                sizeBytes: stat.size,
            };
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function listBackups() {
    return [
        ...listBackupsInDir(AUTO_BACKUP_DIR, "auto"),
        ...listBackupsInDir(DAILY_BACKUP_DIR, "daily"),
        ...listBackupsInDir(MONTHLY_BACKUP_DIR, "monthly"),
        ...listBackupsInDir(MANUAL_BACKUP_DIR, "manual"),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function resolveBackupId(id) {
    const normalized = String(id || "").replace(/\\/g, "/");
    if (!normalized || normalized.includes("..") || path.isAbsolute(normalized)) return null;
    const absolute = path.normalize(path.join(BACKUP_DIR, normalized));
    if (!absolute.startsWith(BACKUP_DIR)) return null;
    if (!fs.existsSync(absolute)) return null;
    return absolute;
}

function getTrashItems() {
    const stmt = db.prepare("SELECT item_json FROM trash_items ORDER BY deleted_at DESC");
    const items = [];
    try {
        while (stmt.step()) {
            const item = safeParseJson(stmt.getAsObject().item_json, null);
            if (item) items.push(item);
        }
        return items;
    } finally {
        stmt.free();
    }
}

function addTrashItems(items) {
    const stamped = (Array.isArray(items) ? items : []).map((item) => ({
        trashId: item.trashId || `trash_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        deletedAt: item.deletedAt || new Date().toISOString(),
        ...item,
    }));

    db.run("BEGIN TRANSACTION");
    try {
        stamped.forEach((item) => {
            db.run(
                "INSERT OR REPLACE INTO trash_items (trash_id, deleted_at, item_json) VALUES (?, ?, ?)",
                [item.trashId, item.deletedAt, JSON.stringify(item)]
            );
        });
        db.run("COMMIT");
        saveDatabaseToDisk();
        return stamped.length;
    } catch (error) {
        db.run("ROLLBACK");
        throw error;
    }
}

function removeTrashItems(ids) {
    const idList = Array.isArray(ids) ? ids : [];
    db.run("BEGIN TRANSACTION");
    try {
        idList.forEach((id) => db.run("DELETE FROM trash_items WHERE trash_id = ?", [id]));
        db.run("COMMIT");
        saveDatabaseToDisk();
        return idList.length;
    } catch (error) {
        db.run("ROLLBACK");
        throw error;
    }
}

async function handleApi(req, res, pathname) {
    try {
        if (req.method === "OPTIONS") {
            sendJson(res, 200, { ok: true });
            return true;
        }

        if (pathname === "/api/health" && req.method === "GET") {
            sendJson(res, 200, { ok: true, dataDir: DATA_DIR, databaseFile: DB_FILE, backupRules: BACKUP_RULES, storage: "sqlite" });
            return true;
        }

        if (pathname === "/api/state" && req.method === "GET") {
            createScheduledBackups();
            sendJson(res, 200, {
                ok: true,
                data: getStateValue("data", DEFAULT_DATA),
                settings: getStateValue("settings", DEFAULT_SETTINGS),
                dataDir: DATA_DIR,
                databaseFile: DB_FILE,
                storage: "sqlite",
            });
            return true;
        }

        if (pathname === "/api/state" && req.method === "POST") {
            const body = await readRequestBody(req);
            createBackup("auto", body.reason || "before save");
            setStateValue("data", body.data || DEFAULT_DATA);
            setStateValue("settings", body.settings || DEFAULT_SETTINGS);
            saveDatabaseToDisk();
            createScheduledBackups();
            sendJson(res, 200, { ok: true, savedAt: new Date().toISOString(), storage: "sqlite" });
            return true;
        }

        if (pathname === "/api/draft" && req.method === "GET") {
            sendJson(res, 200, { ok: true, draft: getStateValue("draft", null) });
            return true;
        }

        if (pathname === "/api/draft" && req.method === "POST") {
            const body = await readRequestBody(req);
            setStateValue("draft", { ...(body.draft || {}), savedAt: new Date().toISOString() });
            saveDatabaseToDisk();
            sendJson(res, 200, { ok: true });
            return true;
        }

        if (pathname === "/api/draft" && req.method === "DELETE") {
            deleteStateValue("draft");
            saveDatabaseToDisk();
            sendJson(res, 200, { ok: true });
            return true;
        }

        if (pathname === "/api/trash" && req.method === "GET") {
            sendJson(res, 200, { ok: true, items: getTrashItems() });
            return true;
        }

        if (pathname === "/api/trash/add" && req.method === "POST") {
            const body = await readRequestBody(req);
            const added = addTrashItems(body.items);
            sendJson(res, 200, { ok: true, added });
            return true;
        }

        if (pathname === "/api/trash/mark-restored" && req.method === "POST") {
            const body = await readRequestBody(req);
            const removed = removeTrashItems(body.trashIds);
            sendJson(res, 200, { ok: true, removed });
            return true;
        }

        if (pathname === "/api/backups" && req.method === "GET") {
            sendJson(res, 200, { ok: true, backups: listBackups(), rules: BACKUP_RULES });
            return true;
        }

        if (pathname === "/api/backups/manual" && req.method === "POST") {
            const body = await readRequestBody(req);
            const backupPath = createBackup("manual", body.reason || "manual backup");
            sendJson(res, 200, { ok: true, backup: backupPath ? path.basename(backupPath) : "" });
            return true;
        }

        if (pathname === "/api/backups/restore" && req.method === "POST") {
            const body = await readRequestBody(req);
            const backupPath = resolveBackupId(body.id);
            if (!backupPath) {
                sendJson(res, 404, { ok: false, error: "Không tìm thấy backup." });
                return true;
            }

            createBackup("manual", "before full restore");
            fs.copyFileSync(backupPath, DB_FILE);
            reloadDatabaseFromDisk();
            sendJson(res, 200, { ok: true, restoredAt: new Date().toISOString(), storage: "sqlite" });
            return true;
        }

        return false;
    } catch (error) {
        console.error(error);
        sendJson(res, 500, { ok: false, error: error.message || "Internal server error" });
        return true;
    }
}

async function startServer() {
    await loadDatabase();

    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
        const pathname = url.pathname;

        if (pathname.startsWith("/api/")) {
            const handled = await handleApi(req, res, pathname);
            if (!handled) sendJson(res, 404, { ok: false, error: "API not found" });
            return;
        }

        const filePath = resolveSafePath(req.url || "/");
        if (!filePath) {
            sendText(res, 403, "Forbidden");
            return;
        }

        fs.readFile(filePath, (error, data) => {
            if (error) {
                if (error.code === "ENOENT") {
                    sendText(res, 404, "File not found");
                } else {
                    sendText(res, 500, "Internal server error");
                }
                return;
            }

            const ext = path.extname(filePath).toLowerCase();
            const contentType = MIME_TYPES[ext] || "application/octet-stream";
            sendText(res, 200, data, contentType);
        });
    });

    server.listen(PORT, HOST, () => {
        console.log(`Website dang chay tai: http://${HOST}:${PORT}`);
        console.log(`SQLite database: ${DB_FILE}`);
        console.log("Nhan Ctrl + C de dung server.");
    });
}

startServer().catch((error) => {
    console.error("Khong khoi dong duoc Grading App SQLite Server:", error.message);
    process.exit(1);
});
