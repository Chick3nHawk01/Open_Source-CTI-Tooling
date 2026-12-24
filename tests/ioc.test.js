const test = require("node:test");
const assert = require("node:assert");
const IOC = require("../src/ioc.js");
const pairs = text => IOC.extract(text).map(i => `${i.type}:${i.value}`);

test("refangs common notations", () => {
  assert.equal(IOC.refang("hxxps[://]evil[.]example[.]com/a"), "https://evil.example.com/a");
  assert.equal(IOC.refang("hxxp://evil(.)com"), "http://evil.com");
  assert.equal(IOC.refang("evil[dot]com bad[@]evil{.}com"), "evil.com bad@evil.com");
  assert.equal(IOC.refang("hxxp[:]//evil[.]com"), "http://evil.com");
});

test("defang and refang round-trip", () => {
  for (const v of ["https://evil.com/a.php?x=1", "8.8.8.8", "bad@evil.com"]) assert.equal(IOC.refang(IOC.defang(v)), v);
});

test("extracts mixed indicators from prose without double-reporting", () => {
  assert.deepEqual(pairs("Beacon to hxxps://c2.evil[.]com/gate.php, then 45.9.148[.]10. Exploits cve-2024-3400 (T1059.001) by G0016."),
    ["url:https://c2.evil.com/gate.php", "cve:CVE-2024-3400", "attack:T1059.001", "attack:G0016", "ipv4:45.9.148.10"]);
});

test("classifies hashes by length", () => {
  assert.deepEqual(pairs(["a".repeat(32), "b".repeat(40), "c".repeat(64)].join("\n")).map(x => x.split(":")[0]).sort(), ["md5", "sha1", "sha256"]);
});

test("ignores file names unless they are defanged", () => {
  assert.deepEqual(pairs("dropped payload.exe and invoice.zip"), []);
  assert.deepEqual(pairs("payload hosted on invoice[.]zip"), ["domain:invoice.zip"]);
});

test("rejects invalid addresses, versions and times", () => {
  assert.deepEqual(pairs("999.1.1.1 1.2.3.4.5 at 12:34:56"), []);
  assert.deepEqual(pairs("2a03:2880:f10c::1"), ["ipv6:2a03:2880:f10c::1"]);
});

test("internal addresses are flagged and never linked out", () => {
  for (const ip of ["10.1.2.3", "172.16.0.9", "192.168.1.1", "127.0.0.1", "100.64.0.1", "fe80::1", "fd00::5"]) {
    const [item] = IOC.extract(ip);
    assert.equal(item.internal, true, ip);
    assert.deepEqual(IOC.pivots(item), [], ip);
  }
  for (const u of ["http://192.168.1.1/admin", "http://intranet/wiki", "https://jira.corp/x", "http://[fe80::1]/"]) {
    assert.deepEqual(IOC.pivots(IOC.extract(u)[0]), [], u);
  }
});

test("pivots are https and encode their input", () => {
  const items = IOC.extract('8.8.8.8 evil.com http://evil.com/a?b="><script> a@evil.com CVE-2024-3400 T1059 AS13335 ' + "a".repeat(64));
  assert.ok(items.length >= 8);
  for (const i of items) for (const [, u] of IOC.pivots(i)) {
    assert.match(u, /^https:\/\//);
    assert.doesNotMatch(u, /["<>\s]/);
  }
});

test("CSV output is defanged and formula-safe", () => {
  assert.match(IOC.toCSV(IOC.extract("evil.com")), /"domain","evil\[\.\]com","no"/);
  assert.match(IOC.toCSV([{ type: "x", value: "=cmd()" }]), /"'=cmd\(\)"/);
});

test("only network indicators are defanged for display", () => {
  assert.deepEqual(IOC.extract("evil.com T1059.001 CVE-2024-3400").map(IOC.display), ["CVE-2024-3400", "T1059.001", "evil[.]com"]);
});
