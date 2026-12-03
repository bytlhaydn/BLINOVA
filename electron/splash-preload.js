
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("startup", {

    onProgress: (callback) => {

        ipcRenderer.on(
            "startup-progress",
            (_event, data) => callback(data)
        );

    }

});
