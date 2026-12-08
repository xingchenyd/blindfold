#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { formatBenchmarkReport, runBenchmark } from './bench/benchmark';
import { createBlindfoldProxy } from './middleware/proxy';
import { extractWatermarks } from './shadow/watermark';
import type { DefenseActionMode } from './types';

const VERSION = '1.0.0';

function printHelp(): void {
  console.log(`
Blindfold v${VERSION} — Zero-Friction Visual-DOM Divergence & Shadow-View Defense

Usage:
  blindfold proxy --target <upstream-url> [options]
  blindfold bench [--sessions <count>] [--json]
  blindfold watermark-verify --input <file-or-string> --secret <secret> [--json]

Commands:
  proxy              Start standalone reverse proxy in front of an upstream web/API app
  bench              Run live 5-profile Red-vs-Blue HTTP benchmark on ephemeral ports
  watermark-verify   Extract & cryptographically verify forensic watermarks in leaked data

Options (proxy):
  --target <url>     Upstream target URL (e.g. http://127.0.0.1:3000)
  --port <number>    Listen port (default: 8080, use 0 for ephemeral)
  --host <addr>      Listen host (default: 0.0.0.0)
  --mode <mode>      Defense mode: shadow | tarpit | block (default: shadow)
  --secret <key>     HMAC/AES master secret (defaults to BLINDFOLD_SECRET or random key)

Options (bench):
  --sessions <n>     Sessions executed per traffic profile (default: 8)
  --json             Output structured JSON report

Options (watermark-verify):
  --input <val>      Path to leaked JSON/CSV/log file OR raw token/JSON string
  --secret <key>     Master secret used by the Blindfold instance
  --json             Output structured JSON verification results
`);
}

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return undefined;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  if (args.includes('--version') || args.includes('-v')) {
    console.log(VERSION);
    return;
  }

  const command = args[0];

  if (command === 'bench') {
    const sessionsRaw = getFlag(args, '--sessions');
    const sessionsPerProfile = sessionsRaw ? Math.max(2, Number(sessionsRaw)) : 8;
    const asJson = args.includes('--json');

    const report = await runBenchmark({ sessionsPerProfile });
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatBenchmarkReport(report));
    }
    return;
  }

  if (command === 'proxy') {
    const targetUrl = getFlag(args, '--target');
    if (!targetUrl) {
      console.error('Error: --target <upstream-url> is required for `blindfold proxy`.');
      process.exitCode = 1;
      return;
    }

    const port = Number(getFlag(args, '--port') ?? '8080');
    const host = getFlag(args, '--host') ?? '0.0.0.0';
    const modeArg = (getFlag(args, '--mode') ?? 'shadow') as DefenseActionMode;
    if (!['shadow', 'tarpit', 'block'].includes(modeArg)) {
      console.error('Error: --mode must be one of shadow, tarpit, or block.');
      process.exitCode = 1;
      return;
    }

    const envSecret = process.env.BLINDFOLD_SECRET;
    const secret =
      getFlag(args, '--secret') ??
      (envSecret && envSecret.length >= 8
        ? envSecret
        : crypto.randomBytes(24).toString('hex'));

    const proxy = createBlindfoldProxy({
      targetUrl,
      secret,
      mode: modeArg,
    });

    const boundPort = await proxy.listen(port, host);
    console.log(`[blindfold] Reverse proxy listening on http://${host}:${boundPort}`);
    console.log(`[blindfold] Forwarding upstream -> ${targetUrl} (mode=${modeArg})`);

    const shutdown = async (): Promise<void> => {
      console.log('\n[blindfold] Gracefully shutting down proxy...');
      await proxy.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    return;
  }

  if (command === 'watermark-verify') {
    const inputArg = getFlag(args, '--input');
    const secret = getFlag(args, '--secret') ?? process.env.BLINDFOLD_SECRET;
    const asJson = args.includes('--json');

    if (!inputArg || !secret) {
      console.error(
        'Error: Both --input <file-or-string> and --secret <secret> are required for `watermark-verify`.'
      );
      process.exitCode = 1;
      return;
    }

    let content = inputArg;
    const resolvedPath = path.resolve(inputArg);
    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      content = fs.readFileSync(resolvedPath, 'utf8');
    }

    const matches = extractWatermarks(content, secret, false);
    const validMatches = matches.filter((m) => m.valid);

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            totalCandidatesFound: matches.length,
            verifiedAuthenticCount: validMatches.length,
            watermarks: matches,
          },
          null,
          2
        )
      );
    } else {
      console.log(`Blindfold Forensic Watermark Verification`);
      console.log(`-----------------------------------------`);
      console.log(`Candidates scanned : ${matches.length}`);
      console.log(`Authentic verified : ${validMatches.length}`);
      for (const wm of matches) {
        console.log(
          `  [${wm.valid ? 'AUTHENTIC' : 'INVALID  '}] type=${wm.type} session=${wm.sessionFingerprint} issued=${wm.issuedAtMinuteUtc} depth=${wm.pageDepth} token=${wm.rawToken}`
        );
      }
    }

    if (validMatches.length === 0) {
      process.exitCode = 2;
    }
    return;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('[blindfold] Fatal error:', err);
  process.exit(1);
});
