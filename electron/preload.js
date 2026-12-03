
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("blinova", {

    platform: "desktop",

    application: "BLINOVA",

    version: "1.0.0",

});
