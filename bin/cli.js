#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { URL } from 'node:url';
import { headerMatches } from '../src/filter.js';
import { toBool } from '../src/util.js';

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.split('=');
      const key = k.replace(/^--/, '');
      if (v !== undefined) args[key] = v; else args[key] = true;
    } else if (a.startsWith('-')) {
      args[a.replace(/^-/, '')] = true;
    } else {
      args._.push(a);
    }
  }
  return args;
}

function nowIso() { return new Date().toISOString(); }

function parseDest(args) {
  const dests = [];
  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    if (a === '--dest') { dests.push(process.argv[++i]); }
    if (a.startsWith('--dest=')) dests.push(a.slice(7));
  }
  return dests;
}

async function forward(dest, req, raw) {
  const u = new URL(dest);
  const headers = { ...req.headers };
  const opts = { method: req.method, headers };
  const mod = await import(u.protocol === 'https:' ? 'node:https' : 'node:http');
  await new Promise((resolve) => {
    const fr = mod.request(u, opts, (res) => {
      res.resume();
      res.on('end', resolve);
    });
    fr.on('error', resolve);
    fr.write(raw);
    fr.end();
  });
}

async function serve(args) {
  const port = Number(args.port || 8787);
  const outDir = args.out || 'saved';
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  const dests = parseDest(args);
  const quiet = toBool(args.quiet, false);

  const server = createServer(async (req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const raw = Buffer.concat(chunks);
      const stamp = nowIso().replace(/[:]/g, '-');
      const path = `${outDir}/${stamp}.json`;
      const record = {
        receivedAt: nowIso(),
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: raw.toString(),
      };
      writeFileSync(path, JSON.stringify(record, null, 2));
      if (args['match-header']) {
        const ok = headerMatches(req.headers, args['match-header']);
        if (!ok) {
          res.writeHead(204);
          return res.end();
        }
      }
      for (const d of dests) await forward(d, req, raw);
      res.writeHead(200, { 'content-type': 'application/json' });
      if (!quiet) res.write(JSON.stringify({ ok: true }));
      res.end();
    });
  });
  server.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`listening on :${port}`);
  });
}

async function replay(args) {
  const dests = parseDest(args);
  const files = args._.filter((f) => f.endsWith('.json'));
  for (const f of files) {
    const data = JSON.parse(readFileSync(f, 'utf8'));
    const raw = Buffer.from(data.body || '');
    const req = { method: data.method || 'POST', headers: data.headers || {} };
    for (const d of dests) await forward(d, req, raw);
  }
}

const args = parseArgs(process.argv);
const cmd = args._[0] || 'serve';
if (cmd === 'serve') serve(args);
else if (cmd === 'replay') replay(args);
else if (cmd === 'help' || args.h) {
  // eslint-disable-next-line no-console
  console.log(`Usage: webhook-relay <serve|replay> [options]\n`);
}
