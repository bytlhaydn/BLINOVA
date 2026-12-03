
const { spawn, execFile } = require("child_process");
const path = require("path");
const fs = require("fs");
const net = require("net");

const { app } = require("electron");

function resolveRoot() {
    const candidates = [process.env.BLINOVA_ROOT,
        app.isPackaged && process.env.PORTABLE_EXECUTABLE_DIR,
        app.isPackaged && path.dirname(process.execPath),
        !app.isPackaged && path.resolve(__dirname, "..")].filter(Boolean);
    for (const candidate of candidates) {
        let dir = path.resolve(candidate);
        while (true) {
            if (["backend/main.py", "broker/mosquitto.conf", "frontend/package.json"].every(f => fs.existsSync(path.join(dir, f)))) return dir;
            const parent = path.dirname(dir);
            if (parent === dir) break;
            dir = parent;
        }
    }
    throw new Error("BLINOVA project not found. Set BLINOVA_ROOT or keep EXE inside project.");
}
const INSTALLED = app.isPackaged && fs.existsSync(path.join(process.resourcesPath, "payload", "backend", "main.py"));
const PAYLOAD = INSTALLED ? path.join(process.resourcesPath, "payload") : null;
const ROOT = INSTALLED ? path.join(app.getPath("userData"), "runtime") : resolveRoot();
const LOG_DIR = path.join(ROOT, "electron", "logs");
function executable(env, name, candidates) {
    if (process.env[env]) return process.env[env];
    const found = candidates.filter(Boolean).find(p => fs.existsSync(p));
    if (found) return found;
    return name;
}
const local = process.env.LOCALAPPDATA || "";
const pf = process.env.ProgramFiles || "";
const PYTHON = INSTALLED ? path.join(PAYLOAD,"python","python.exe") : executable("BLINOVA_PYTHON", "python.exe", [path.join(ROOT,".venv","Scripts","python.exe"), path.join(local,"Programs","Python","Python313","python.exe")]);
const NODE = INSTALLED ? path.join(PAYLOAD,"node","node.exe") : executable("BLINOVA_NODE", "node.exe", [path.join(pf,"nodejs","node.exe")]);
const MOSQUITTO = INSTALLED ? path.join(PAYLOAD,"mosquitto","mosquitto.exe") : executable("BLINOVA_MOSQUITTO", "mosquitto.exe", [path.join(pf,"mosquitto","mosquitto.exe")]);
const processes = new Map();
let stopping = false;
let stopPromise = null;
fs.mkdirSync(LOG_DIR, { recursive: true });

// PORT CONTROL

function isPortOpen(port) {

    return new Promise((resolve) => {

        const socket = new net.Socket();

        let completed = false;

        function finish(result) {

            if (completed) return;

            completed = true;

            socket.destroy();

            resolve(result);

        }

        socket.setTimeout(1000);

        socket.once("connect", () => finish(true));
        socket.once("error", () => finish(false));
        socket.once("timeout", () => finish(false));

        socket.connect(port, "127.0.0.1");

    });

}


// DELAY

function delay(ms) {

    return new Promise((resolve) => {

        setTimeout(resolve, ms);

    });

}


// START PROCESS

function startProcess(name, executable, args, cwd) {

    if (stopping) throw new Error("Startup cancelled");
    if (path.isAbsolute(executable) && !fs.existsSync(executable)) {

        throw new Error(
            `${name} executable not found: ${executable}`
        );

    }

    const logPath = path.join(
        LOG_DIR,
        `${name.toLowerCase()}.log`
    );

    const log = fs.createWriteStream(logPath, {

        flags: "a"

    });

    log.on("error", console.error);

    log.write(
        `\n[${new Date().toISOString()}] Starting ${name}\n`
    );

    const child = spawn(executable, args, {

        cwd,

        windowsHide: true,

        shell: false,

        stdio: [name === "Backend" ? "pipe" : "ignore", "pipe", "pipe"],

        env: {

            ...process.env,

            PYTHONUNBUFFERED: "1",
            ...(INSTALLED ? {BLINOVA_DATA_ROOT: ROOT, BLINOVA_MOSQUITTO: MOSQUITTO, PYTHONPATH: PAYLOAD, PYTHONNOUSERSITE: "1", HOSTNAME: "127.0.0.1", PORT: "3000"} : {})

        }

    });

    const service = {

        child,

        failed: false,

        error: null

    };

    processes.set(name, service);

    child.stdin?.on("error", error => console.error(error.message));
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });

    child.on("error", (error) => {

        service.failed = true;

        service.error = error.message;

        log.write(`[ERROR] ${error.message}\n`);

    });

    child.on("exit", (code) => {

        service.failed = true;

        service.error = `Process exited: ${code}`;

        log.write(`[EXIT] ${code}\n`);

    });

    child.on("close", () => {

        log.end();

    });

    return service;

}


// WAIT FOR SERVICE

async function waitForService(
    name,
    check,
    timeout = 60000
) {

    const started = Date.now();

    while (Date.now() - started < timeout) {

        if (stopping) {

            throw new Error("Startup cancelled");

        }

        const service = processes.get(name);

        if (service?.failed) {

            throw new Error(
                `${name}: ${service.error}`
            );

        }

        if (await check()) {

            return;

        }

        await delay(500);

    }

    throw new Error(
        `${name} startup timeout. Check logs.`
    );

}


// HTTP HEALTH CHECK

async function checkHTTP(url, validator) {

    try {

        const response = await fetch(url, {

            signal: AbortSignal.timeout(2000)

        });

        if (!response.ok) return false;

        if (validator) {

            const data = await response.json();

            return validator(data);

        }

        return true;

    } catch {

        return false;

    }

}


// START ALL SERVICES

async function startAllServices(
    onProgress = () => { }
) {

    stopping = false;
    stopPromise = null;

    try {

        // PORT CHECK

        onProgress(
            "Checking system ports...", 5
        );

        for (const port of [8883, 8000, 3000]) {

            if (await isPortOpen(port)) {

                throw new Error(

                    `Port ${port} is already in use. ` +

                    "Close existing services first."

                );

            }

        }

        await delay(500);


        // MQTT BROKER
        if (INSTALLED) {
            fs.mkdirSync(path.join(ROOT,"broker"), {recursive:true});
            fs.copyFileSync(path.join(PAYLOAD,"mosquitto.conf"),path.join(ROOT,"broker","mosquitto.conf"));
            await new Promise((resolve,reject) => {
                execFile(PYTHON,["-m","backend.provision"],{cwd:ROOT,windowsHide:true,timeout:60000,env:{...process.env,BLINOVA_DATA_ROOT:ROOT,BLINOVA_MOSQUITTO:MOSQUITTO,PYTHONPATH:PAYLOAD,PYTHONNOUSERSITE:"1"}},(error,stdout,stderr)=>error?reject(new Error("Provisioning failed: "+stderr)):resolve());
            });
        }

        onProgress(
            "Starting MQTT TLS Broker...", 15
        );

        startProcess(

            "Mosquitto",

            MOSQUITTO,

            [
                "-c",

                path.join(
                    ROOT,
                    "broker",
                    "mosquitto.conf"
                ),

                "-v"
            ],

            ROOT

        );

        await waitForService(

            "Mosquitto",

            () => isPortOpen(8883)

        );

        onProgress(
            "MQTT Broker listening", 35
        );

        await delay(700);


        // FASTAPI BACKEND

        onProgress(
            "Starting FastAPI Backend...", 40
        );

        startProcess(

            "Backend",

            PYTHON,

            [
                "-m",

                "backend.desktop_runner"
            ],

            ROOT

        );

        await waitForService(

            "Backend",

            () => checkHTTP(

                "http://127.0.0.1:8000/",

                (data) =>

                    data.system === "BLINOVA" &&

                    data.api_status === "ONLINE"

            )

        );

        onProgress(
            "FastAPI Backend ready", 65
        );

        await delay(700);


        // NEXT.JS FRONTEND

        onProgress(
            "Starting Control Center...", 70
        );

        const frontend = path.join(
            INSTALLED ? PAYLOAD : ROOT,
            "frontend"
        );

        const nextExecutable = INSTALLED ? path.join(frontend,"server.js") : path.join(

            frontend,

            "node_modules",

            "next",

            "dist",

            "bin",

            "next"

        );

        if (!fs.existsSync(nextExecutable)) {

            throw new Error(
                "Next.js dependencies not found."
            );

        }

        startProcess(

            "Frontend",

            NODE,

            [
                nextExecutable,

                ... (INSTALLED ? [] : ["start",

                "--hostname",

                "127.0.0.1",

                "--port",

                "3000"])
            ],

            frontend

        );

        await waitForService(

            "Frontend",

            () => checkHTTP(
                "http://127.0.0.1:3000/"
            ),

            120000

        );

        onProgress(
            "All services ready", 100
        );

        await delay(1000);

    } catch (error) {

        await stopAllServices();

        throw error;

    }

}


// STOP PROCESS TREE

function exited(child) {
    return child.exitCode !== null || child.signalCode !== null || !child.pid;
}
function waitExit(child, timeout) {
    return new Promise(resolve => {
        if (exited(child)) return resolve(true);
        const done = () => { clearTimeout(timer); child.removeListener("exit", done); resolve(true); };
        const timer = setTimeout(() => { child.removeListener("exit", done); resolve(exited(child)); }, timeout);
        child.once("exit", done);
    });
}
async function stopProcess(name, service) {
    const child = service.child;
    if (exited(child)) return;
    if (name === "Backend" && child.stdin?.writable) {
        child.stdin.end("STOP\n");
        if (await waitExit(child, 15000)) return;
    }
    await new Promise(resolve => execFile("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], {windowsHide:true}, error => {
        if (error && !exited(child)) console.error(`Shutdown ${name}: ${error.message}`);
        resolve();
    }));
    if (!(await waitExit(child, 5000))) throw new Error(`${name} did not exit`);
}
function stopAllServices() {
    stopping = true;
    if (stopPromise) return stopPromise;
    stopPromise = (async () => {
        const errors = [];
        for (const [name, service] of Array.from(processes.entries()).reverse()) {
            try { await stopProcess(name, service); processes.delete(name); }
            catch (error) { errors.push(error.message); }
        }
        if (errors.length) throw new Error(errors.join("; "));
    })().finally(() => { stopPromise = null; });
    return stopPromise;
}
module.exports = { startAllServices, stopAllServices, LOG_DIR };
