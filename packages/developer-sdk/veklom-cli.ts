#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKLOM Developer CLI
 * Independently verify Plane-2 Guard Spine, Seked FSM, Math Proofs,
 * JIT WebMCP tool leases, Commercial Quotes, and the 5-Step Microsoft Demo.
 */

import {
  VeklomClient,
  VeklomCommercialTier,
  VeklomWebMcpScope,
} from './veklom-sdk';

function parseFlag(args: string[], name: string, fallback = ''): string {
  const prefix = `--${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] || 'help';
  const baseUrl =
    parseFlag(args, 'url') || process.env.VEKLOM_BASE_URL || 'http://localhost:3000';
  const client = new VeklomClient({
    baseUrl,
    bearerToken: process.env.VEKLOM_API_TOKEN,
  });

  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(`VEKLOM CLI (${baseUrl})
Commands:
  health                                  Check server health and E-Stop status
  demo-5step                              Run 5-step governed verification proof (+ unauthorized rejection)
  webmcp-tools [--scope=observer]         List JIT-leased WebMCP tools for scope (observer|builder|auditor|operator|commerce)
  verify-sketch "<code>"                  Run Plane-2 Guard Spine check on candidate code
  seked                                   Inspect current Seked 100K FSM state & ML-DSA queue
  proofs                                  Execute formal mathematical proof suite
  billing-quote [--tier=enterprise-site]  Calculate commercial/M2M/p5.js pledge quote
  export-evidence [--locale=en-CA]        Export Microsoft Sentinel DCR receipt batch`);
    return;
  }

  let res: {status: number; ok: boolean; data: unknown};
  switch (cmd) {
    case 'health':
      res = await client.health();
      break;
    case 'demo-5step':
      res = await client.runFiveStepGovernedDemo();
      break;
    case 'webmcp-tools': {
      const scope = (parseFlag(args, 'scope', 'observer') || 'observer') as VeklomWebMcpScope;
      res = await client.getScopedWebMcpTools(scope);
      break;
    }
    case 'verify-sketch': {
      const code = args.slice(1).filter((a) => !a.startsWith('--')).join(' ');
      if (!code.trim()) {
        console.error('Usage: veklom-cli verify-sketch "function draw(){ circle(50,50,20); }"');
        process.exit(1);
      }
      res = await client.verifySketch(code);
      break;
    }
    case 'seked':
      res = await client.getSekedState();
      break;
    case 'proofs':
      res = await client.runMathProofs();
      break;
    case 'billing-quote': {
      const tier = (parseFlag(args, 'tier', 'enterprise-site') || 'enterprise-site') as VeklomCommercialTier;
      const seats = Number(parseFlag(args, 'seats', '25')) || 25;
      const m2mApiCalls = Number(parseFlag(args, 'calls', '50000')) || 50000;
      const p5SustainabilityPledgePct = Number(parseFlag(args, 'pledge', '1.5'));
      res = await client.getCommercialQuote({
        tier,
        seats,
        m2mApiCalls,
        p5SustainabilityPledgePct,
      });
      break;
    }
    case 'export-evidence': {
      const locale = parseFlag(args, 'locale', 'en-CA') === 'fr-CA' ? 'fr-CA' : 'en-CA';
      res = await client.exportSentinelAudit(locale);
      break;
    }
    default:
      console.error(`Unknown command: ${cmd}. Run with --help for usage.`);
      process.exit(1);
  }

  console.log(JSON.stringify({httpStatus: res.status, ok: res.ok, result: res.data}, null, 2));
  if (!res.ok && res.status !== 403 && res.status !== 423) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error('[veklom-cli] Error:', err?.message || err);
  process.exit(1);
});
