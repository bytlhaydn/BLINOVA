const { screen } = require("electron");
const {
    app,
    BrowserWindow,
    Menu,
    dialog
} = require("electron");

const path = require("path");
app.setAppUserModelId("com.blinova.controlcenter");
const {
    startAllServices,
    stopAllServices,
    LOG_DIR
} = require("./services");


// CONFIGURATION

const FRONTEND_URL = "http://127.0.0.1:3000";

const ICON_PATH = path.join(
    __dirname,
    "assets",
    "icon.ico"
);

let mainWindow = null;
let splashWindow = null;

let shuttingDown = false;
let shutdownComplete = false;
let startupPromise = null;


// SINGLE INSTANCE CONTROL

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {

    app.quit();

} else {

    app.on("second-instance", () => {

        const window = mainWindow || splashWindow;

        if (window && !window.isDestroyed()) {

            if (window.isMinimized()) {
                window.restore();
            }

            window.show();
            window.focus();

        }

    });

}


// SPLASH SCREEN

async function createSplashWindow() {

    splashWindow = new BrowserWindow({

        width: 580,
        height: 440,
        fullscreen: false,
        frame: false,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        closable: false,

        alwaysOnTop: true,
        skipTaskbar: true,
        center: true,

        backgroundColor: "#070b11",

        icon: ICON_PATH,

        show: false,

        webPreferences: {

            preload: path.join(
                __dirname,
                "splash-preload.js"
            ),

            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            webSecurity: true

        }

    });

    splashWindow.webContents.setWindowOpenHandler(
        () => ({ action: "deny" })
    );

    splashWindow.webContents.on(
        "will-navigate",
        (event) => event.preventDefault()
    );

    splashWindow.on("closed", () => {

        splashWindow = null;

    });

    await splashWindow.loadFile(
        path.join(__dirname, "splash.html")
    );

    const display = screen.getPrimaryDisplay();
    const { x, y, width, height } = display.bounds;

    const [splashWidth, splashHeight] =
        splashWindow.getSize();

    splashWindow.setPosition(
        Math.round(x + (width - splashWidth) / 2),
        Math.round(y + (height - splashHeight) / 2)
    );

    splashWindow.show();
}


// UPDATE SPLASH PROGRESS

function updateProgress(message, progress) {

    console.log(`[STARTUP] ${progress}% - ${message}`);

    if (
        splashWindow &&
        !splashWindow.isDestroyed()
    ) {

        splashWindow.webContents.send(

            "startup-progress",

            {
                message,
                progress
            }

        );

    }

}


// CLOSE SPLASH

function closeSplashWindow() {

    if (
        splashWindow &&
        !splashWindow.isDestroyed()
    ) {

        splashWindow.destroy();

    }

}


// MAIN WINDOW

async function createMainWindow() {

    mainWindow = new BrowserWindow({

        width: 1600,
        height: 1000,

        minWidth: 1100,
        minHeight: 700,

        title: "BLINOVA Control Center",

        icon: ICON_PATH,

        backgroundColor: "#070b11",

        autoHideMenuBar: true,

        show: false,

        webPreferences: {

            preload: path.join(
                __dirname,
                "preload.js"
            ),

            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
            webSecurity: true

        }

    });

    Menu.setApplicationMenu(null);
    mainWindow.webContents.on(
        "before-input-event",
        (event, input) => {
            if (input.type === "keyDown" && input.key === "F11") {
                event.preventDefault();

                mainWindow.setFullScreen(
                    !mainWindow.isFullScreen()
                );
            }
        }
    );
    mainWindow.webContents.setWindowOpenHandler(
        () => ({ action: "deny" })
    );

    mainWindow.webContents.on(

        "will-navigate",

        (event, url) => {

            if (
                new URL(url).origin !== FRONTEND_URL
            ) {

                event.preventDefault();

            }

        }

    );

    mainWindow.webContents.on(

        "will-redirect",

        (event, url) => {

            if (
                new URL(url).origin !== FRONTEND_URL
            ) {

                event.preventDefault();

            }

        }

    );

    mainWindow.on("closed", () => {

        mainWindow = null;

    });

    await mainWindow.loadURL(FRONTEND_URL);

    if (shuttingDown) return;

    mainWindow.setFullScreen(true);
    mainWindow.show();

    closeSplashWindow();

}


// APPLICATION STARTUP

async function startApplication() {

    try {

        await createSplashWindow();

        if (shuttingDown) return;

        updateProgress(
            "Initializing BLINOVA...", 0
        );

        await startAllServices(updateProgress);

        if (shuttingDown) return;

        updateProgress(
            "Opening Control Center...", 100
        );

        await new Promise((resolve) => {

            setTimeout(resolve, 700);

        });

        if (shuttingDown) return;

        await createMainWindow();

    } catch (error) {

        if (shuttingDown) return;

        console.error(
            "[STARTUP ERROR]",
            error
        );

        dialog.showErrorBox(

            "BLINOVA Startup Error",

            "The system could not be started.\n\n" +

                error.message +

                "\n\nCheck the service logs in:\n" +

                LOG_DIR
        );

        app.quit();

    }

}


// APPLICATION SHUTDOWN

async function shutdownApplication() {

    if (shuttingDown) return;

    shuttingDown = true;

    console.log(
        "[SYSTEM] Shutting down BLINOVA..."
    );

    try {

        await stopAllServices();

        if (startupPromise) {

            await startupPromise.catch(() => { });

        }

        await stopAllServices();

        console.log(
            "[SYSTEM] Service shutdown completed."
        );

    } catch (error) {

        console.error(
            "[SHUTDOWN ERROR]",
            error
        );

    } finally {

        shutdownComplete = true;

        app.quit();

    }

}


// ELECTRON LIFECYCLE

if (gotLock) {

    app.whenReady().then(() => {

        if (shuttingDown) return;

        startupPromise = startApplication();

    });

    app.on("window-all-closed", () => {

        app.quit();

    });

    app.on("before-quit", (event) => {

        if (shutdownComplete) return;

        event.preventDefault();

        shutdownApplication();

    });

}

