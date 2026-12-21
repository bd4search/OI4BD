// No network access in the OCR engine, even if an upstream default changes.
const deny = () => { throw new Error('OCR runtime network access is disabled; provision local models explicitly.'); };
globalThis.fetch = async () => deny();
for (const name of ['node:http', 'node:https']) { const module = require(name); module.request = deny; module.get = deny; }
const net = require('node:net'); net.connect = deny; net.createConnection = deny; net.Socket.prototype.connect = deny;
require('node:tls').connect = deny;
require('node:dgram').createSocket = deny;
require('tesseract.js/src/worker-script/node/index.js');
