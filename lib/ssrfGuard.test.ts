/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {isBlockedIpAddress, pinnedSafeFetch, validateAndPinExternalUrl} from './ssrfGuard';

test('isBlockedIpAddress catches IPv4 private, metadata, and IPv4-mapped IPv6 bypasses', () => {
  assert.equal(isBlockedIpAddress('127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('169.254.169.254'), true);
  assert.equal(isBlockedIpAddress('10.0.0.42'), true);
  assert.equal(isBlockedIpAddress('172.16.5.1'), true);
  assert.equal(isBlockedIpAddress('192.168.1.10'), true);
  assert.equal(isBlockedIpAddress('100.64.0.1'), true);
  assert.equal(isBlockedIpAddress('::1'), true);
  assert.equal(isBlockedIpAddress('fe80::1'), true);
  assert.equal(isBlockedIpAddress('fd00:ec2::254'), true);
  assert.equal(isBlockedIpAddress('::ffff:127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('::ffff:7f00:1'), true);
  assert.equal(isBlockedIpAddress('::ffff:169.254.169.254'), true);
  assert.equal(isBlockedIpAddress('8.8.8.8'), false);
  assert.equal(isBlockedIpAddress('2606:4700:4700::1111'), false);
});

test('validateAndPinExternalUrl rejects credentials, obfuscated IPs, and DNS rebinding to private IPs', async () => {
  const cred = await validateAndPinExternalUrl('https://user:pass@example.com/api');
  assert.equal(cred.valid, false);

  const hexIp = await validateAndPinExternalUrl('https://0x7f000001/latest/meta-data');
  assert.equal(hexIp.valid, false);

  const decIp = await validateAndPinExternalUrl('https://2130706433/');
  assert.equal(decIp.valid, false);

  const octalIp = await validateAndPinExternalUrl('https://0177.0.0.1/');
  assert.equal(octalIp.valid, false);

  const rebind = await validateAndPinExternalUrl('https://rebind.attacker.example/hook', {
    dnsLookup: (async () => [
      {address: '93.184.216.34', family: 4},
      {address: '127.0.0.1', family: 4},
    ]) as any,
  });
  assert.equal(rebind.valid, false);
  assert.match(rebind.reason || '', /blocked address/i);

  const rebindV6 = await validateAndPinExternalUrl('https://rebind-v6.attacker.example/hook', {
    dnsLookup: (async () => [
      {address: '2606:4700:4700::1111', family: 6},
      {address: '::ffff:169.254.169.254', family: 6},
    ]) as any,
  });
  assert.equal(rebindV6.valid, false);

  const clean = await validateAndPinExternalUrl('https://telemetry.example.com/feed', {
    dnsLookup: (async () => [{address: '93.184.216.34', family: 4}]) as any,
  });
  assert.equal(clean.valid, true);
  assert.equal(clean.pinnedAddress, '93.184.216.34');
  assert.equal(clean.pinnedFamily, 4);
});

test('pinnedSafeFetch blocks redirect chains to private IPs and strips credentials across host changes', async () => {
  const seenHeaders: Record<string, string | string[] | undefined>[] = [];
  let serverBUrl = '';
  const serverA = http.createServer((req, res) => {
    if (req.url === '/to-metadata') {
      res.writeHead(302, {Location: 'http://169.254.169.254/latest/meta-data/'});
      res.end();
      return;
    }
    if (req.url === '/to-b') {
      res.writeHead(302, {Location: serverBUrl + '/final'});
      res.end();
      return;
    }
    res.writeHead(200);
    res.end('ok');
  });
  const serverB = http.createServer((req, res) => {
    seenHeaders.push(req.headers);
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({ok: true}));
  });

  await new Promise<void>((r) => serverA.listen(0, '127.0.0.1', r));
  await new Promise<void>((r) => serverB.listen(0, '127.0.0.1', r));
  const portA = (serverA.address() as any).port;
  const portB = (serverB.address() as any).port;
  serverBUrl = `http://127.0.0.1:${portB}`;

  try {
    await assert.rejects(
      () => pinnedSafeFetch(`http://127.0.0.1:${portA}/to-metadata`, {allowLocalOptIn: false}),
      /Disallowed protocol|Blocked/,
    );

    const res = await pinnedSafeFetch(`http://127.0.0.1:${portA}/to-b`, {
      allowLocalOptIn: true,
      headers: {
        Authorization: 'Bearer secret-token',
        Cookie: 'session=abc',
        'Proxy-Authorization': 'Basic xyz',
        Accept: 'application/json',
      },
    });
    assert.equal(res.status, 200);
    assert.equal(seenHeaders.length, 1);
    assert.equal(seenHeaders[0].authorization, undefined);
    assert.equal(seenHeaders[0].cookie, undefined);
    assert.equal(seenHeaders[0]['proxy-authorization'], undefined);
    assert.equal(seenHeaders[0].accept, 'application/json');
  } finally {
    serverA.close();
    serverB.close();
  }
});
