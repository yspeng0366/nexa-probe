const http = require('http');
const os = require('os');
const fs = require('fs');
const rd = f => { try { return fs.readFileSync(f,'utf8').trim(); } catch { return null; } };
const started = Date.now();
async function egress() {
  try {
    const r = await fetch('http://ip-api.com/json/?fields=status,country,regionName,city,isp,as,query,hosting,proxy,mobile', { signal: AbortSignal.timeout(8000) });
    return await r.json();
  } catch (e) { return { error: String(e && e.message || e) }; }
}
const server = http.createServer(async (req, res) => {
  if (req.url === '/health') { res.writeHead(200, {'content-type':'text/plain'}); return res.end('ok'); }
  const info = {
    probe: 'nexa-probe',
    time: new Date().toISOString(),
    uptimeSec: Math.round((Date.now()-started)/1000),
    hostname: os.hostname(),
    platform: os.platform(), arch: os.arch(), release: os.release(),
    cpus: os.cpus().length, cpuModel: os.cpus()[0] && os.cpus()[0].model,
    totalMemMB: Math.round(os.totalmem()/1048576), freeMemMB: Math.round(os.freemem()/1048576),
    loadavg: os.loadavg(), node: process.version,
    cgroup: { memoryMax: rd('/sys/fs/cgroup/memory.max'), cpuMax: rd('/sys/fs/cgroup/cpu.max'), memoryCurrent: rd('/sys/fs/cgroup/memory.current') },
    envHints: Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(PORT|NODE_ENV|TZ|REGION|HOSTNAME)$/.test(k))),
    egress: await egress()
  };
  res.writeHead(200, {'content-type':'application/json'});
  res.end(JSON.stringify(info, null, 2));
});
const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => console.log('nexa-probe listening on', port));
