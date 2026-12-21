// reports/index.html ko default browser mein kholta hai (Windows / Mac / Linux)
const { exec } = require('child_process');
const path = require('path');
const file = path.resolve(__dirname, '..', 'reports', 'index.html');
const cmd = process.platform === 'win32' ? `start "" "${file}"` : process.platform === 'darwin' ? `open "${file}"` : `xdg-open "${file}"`;
exec(cmd);
