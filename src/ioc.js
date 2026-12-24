/* Indicator parsing and pivot links. Pure functions: nothing here makes a network request. */
const IOC = (() => {
  const enc = encodeURIComponent;
  // File extensions that look like domains in prose. Accepted as domains only when written defanged.
  const FILE_EXT = new Set(("exe dll sys pdf txt log csv json xml yml yaml doc docx docm xls xlsx xlsm ppt pptx rtf " +
    "zip rar gz tar iso img lnk bat cmd ps1 psm1 vbs vbe js jse wsf hta jar apk elf bin dat tmp bak cfg conf ini php asp aspx jsp " +
    "html htm css png jpg jpeg gif svg ico msi msix py rb pl go rs so md eml msg local internal lan corp").split(" "));

  function refang(text) {
    return String(text)
      .replace(/h(?:xx|\*\*|tt)p(s?)(?=\s*(?:\[?:\]?|:)\s*(?:\/\/|\[\/\/\]))/gi, "http$1")
      .replace(/\[:\/\/\]/g, "://").replace(/\[:\]/g, ":").replace(/\[\/\/\]/g, "//").replace(/\[\/\]/g, "/")
      .replace(/hxxp(s?):/gi, "http$1:")
      .replace(/\s?[\[({]\s?(?:\.|dot)\s?[\])}]\s?/gi, ".")
      .replace(/\s?[\[({]\s?(?:@|at)\s?[\])}]\s?/gi, "@");
  }

  function defang(value) {
    return String(value).replace(/^http/i, "hxxp").replace(/:\/\//, "[://]").replace(/@/g, "[@]").replace(/\./g, "[.]");
  }

  function validV4(ip) {
    const p = ip.split(".");
    return p.length === 4 && p.every(o => /^\d{1,3}$/.test(o) && +o <= 255);
  }

  function validV6(ip) {
    if (!/^[0-9a-f:]+$/i.test(ip) || /:::/.test(ip)) return false;
    const halves = ip.split("::");
    if (halves.length > 2) return false;
    const groups = halves.flatMap(h => (h ? h.split(":") : []));
    if (!groups.every(g => /^[0-9a-f]{1,4}$/i.test(g))) return false;
    return halves.length === 2 ? groups.length >= 1 && groups.length < 8 : groups.length === 8;
  }

  /* Addresses that no external service can say anything useful about, and that reveal internal layout. */
  function isInternal(type, v) {
    if (type === "ipv4") {
      const [a, b, c] = v.split(".").map(Number);
      return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
        (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19)) ||
        (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113);
    }
    if (type === "url") {
      const h = hostOf(v);
      if (validV4(h)) return isInternal("ipv4", h);
      if (h.includes(":")) return isInternal("ipv6", h);
      return !h.includes(".") || isInternal("domain", h);
    }
    if (type === "domain") return /\.(?:local|internal|lan|corp|home|localdomain)$/i.test(v);
    if (type === "ipv6") return /^(?:::1$|f[cd]|fe[89ab]|ff|2001:0?db8)/i.test(v);
    return false;
  }

  const PATTERNS = [
    ["url", /\bhttps?:\/\/[^\s"'<>|\\^`{}]+/gi],
    ["email", /\b[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi],
    ["cve", /\bCVE-\d{4}-\d{4,}\b/gi],
    ["sha256", /\b[a-f0-9]{64}\b/gi],
    ["sha1", /\b[a-f0-9]{40}\b/gi],
    ["md5", /\b[a-f0-9]{32}\b/gi],
    ["eth", /\b0x[a-f0-9]{40}\b/gi],
    ["btc", /\b(?:bc1[a-z0-9]{25,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})\b/g],
    ["attack", /\b(?:T\d{4}(?:\.\d{3})?|[GS]\d{4}|TA\d{4})\b/g],
    ["asn", /\bAS\d{1,10}\b/g],
    ["ipv4", /(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d.]*\d)/g],
    ["ipv6", /(?<![\w:.])(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}(?![\w:])/gi],
    ["domain", /(?<![\w@.-])(?:(?:xn--)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:xn--[a-z0-9-]{2,59}|[a-z]{2,24})(?![\w-]|\.\w)/gi],
  ];

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^\[|\]$/g, "").toLowerCase(); } catch { return ""; }
  }

  function extract(input) {
    const raw = String(input);
    const defangedHosts = new Set();
    for (const token of raw.split(/\s+/)) {
      if (/[\[({](?:\.|dot)[\])}]/i.test(token)) {
        const t = refang(token).toLowerCase().replace(/[^a-z0-9.-]+/g, " ").trim();
        t.split(" ").forEach(x => defangedHosts.add(x.replace(/^\.+|\.+$/g, "")));
      }
    }
    let text = refang(raw);
    const found = new Map();
    const add = (type, value) => {
      const key = type + "|" + value;
      if (!found.has(key)) found.set(key, { type, value, internal: isInternal(type, value) });
    };
    for (const [type, re] of PATTERNS) {
      // Each match is blanked out so that a URL's host or an email's domain is not reported twice.
      text = text.replace(re, m => {
        let v = m;
        if (type === "url") {
          v = v.replace(/[.,;:!?]+$/, "");
          if (!v.includes("(")) v = v.replace(/\)+$/, "");
          if (!v.includes("[")) v = v.replace(/\]+$/, "");
          if (!hostOf(v)) return m;
        } else if (type === "ipv4") {
          if (!validV4(v)) return m;
        } else if (type === "ipv6") {
          if (!validV6(v)) return m;
          v = v.toLowerCase();
        } else if (type === "domain") {
          v = v.toLowerCase();
          if (FILE_EXT.has(v.split(".").pop()) && !defangedHosts.has(v)) return m;
        } else if (type === "cve") v = v.toUpperCase();
        else if (["sha256", "sha1", "md5", "email", "eth"].includes(type)) v = v.toLowerCase();
        add(type, v);
        return " ".repeat(m.length);
      });
    }
    return [...found.values()];
  }

  function hostPivots(host) {
    const type = validV4(host) ? "ipv4" : validV6(host) ? "ipv6" : "domain";
    return isInternal(type, host) ? [] : pivots({ type, value: host });
  }

  /* Links to existing public records. None of them submits a sample or starts a scan. */
  function pivots({ type, value, internal }) {
    if (internal) return [];
    const v = enc(value);
    switch (type) {
      case "ipv4":
      case "ipv6":
        return [
          ["VirusTotal", `https://www.virustotal.com/gui/ip-address/${v}`],
          ["GreyNoise", `https://viz.greynoise.io/ip/${v}`],
          ["AbuseIPDB", `https://www.abuseipdb.com/check/${v}`],
          ["ThreatFox", `https://threatfox.abuse.ch/browse.php?search=ioc%3A${v}`],
          ["OTX", `https://otx.alienvault.com/indicator/ip/${v}`],
          ["Shodan", `https://www.shodan.io/host/${v}`],
          ["Censys", `https://platform.censys.io/hosts/${v}`],
          ["urlscan", `https://urlscan.io/search/#${enc(`page.ip:"${value}"`)}`],
          ["BGP", `https://bgp.he.net/ip/${v}`],
        ];
      case "domain":
        return [
          ["VirusTotal", `https://www.virustotal.com/gui/domain/${v}`],
          ["urlscan", `https://urlscan.io/search/#${enc(`page.domain:"${value}"`)}`],
          ["URLhaus", `https://urlhaus.abuse.ch/browse.php?search=${v}`],
          ["ThreatFox", `https://threatfox.abuse.ch/browse.php?search=ioc%3A${v}`],
          ["OTX", `https://otx.alienvault.com/indicator/domain/${v}`],
          ["crt.sh", `https://crt.sh/?q=${v}`],
          ["SecurityTrails", `https://securitytrails.com/domain/${v}/dns`],
          ["WHOIS", `https://who.is/whois/${v}`],
          ["Wayback", `https://web.archive.org/web/*/${v}`],
        ];
      case "url": {
        const host = hostOf(value);
        return [
          ["VirusTotal", `https://www.virustotal.com/gui/search/${enc(v)}`],
          ["urlscan", `https://urlscan.io/search/#${enc(`page.url:"${value}"`)}`],
          ["URLhaus", `https://urlhaus.abuse.ch/browse.php?search=${v}`],
          ...hostPivots(host).map(([n, u]) => [`Host: ${n}`, u]),
        ];
      }
      case "email":
        return hostPivots(value.split("@")[1]).map(([n, u]) => [`Domain: ${n}`, u]);
      case "md5":
      case "sha1":
      case "sha256":
        return [
          ["VirusTotal", `https://www.virustotal.com/gui/file/${v}`],
          ["MalwareBazaar", `https://bazaar.abuse.ch/browse.php?search=${type}%3A${v}`],
          ["ThreatFox", `https://threatfox.abuse.ch/browse.php?search=ioc%3A${v}`],
          ["Triage", `https://tria.ge/s?q=${v}`],
          ["Hybrid Analysis", `https://www.hybrid-analysis.com/search?query=${v}`],
          ["OTX", `https://otx.alienvault.com/indicator/file/${v}`],
        ];
      case "cve":
        return [
          ["NVD", `https://nvd.nist.gov/vuln/detail/${v}`],
          ["CVE.org", `https://www.cve.org/CVERecord?id=${v}`],
          ["CISA KEV", `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=${v}`],
          ["EPSS (JSON)", `https://api.first.org/data/v1/epss?cve=${v}`],
          ["CIRCL", `https://vulnerability.circl.lu/vuln/${v}`],
          ["Exploit-DB", `https://www.exploit-db.com/search?cve=${enc(value.replace(/^CVE-/, ""))}`],
          ["GitHub PoCs", `https://github.com/search?type=repositories&q=${v}`],
        ];
      case "attack": {
        if (value.startsWith("TA")) return [["ATT&CK", `https://attack.mitre.org/tactics/${v}/`]];
        if (value.startsWith("G")) return [["ATT&CK", `https://attack.mitre.org/groups/${v}/`]];
        if (value.startsWith("S")) return [["ATT&CK", `https://attack.mitre.org/software/${v}/`]];
        return [
          ["ATT&CK", `https://attack.mitre.org/techniques/${value.replace(".", "/")}/`],
          ["Sigma rules", `https://github.com/search?type=code&q=${enc(`repo:SigmaHQ/sigma attack.${value.toLowerCase()}`)}`],
          ["Atomic tests", `https://github.com/redcanaryco/atomic-red-team/blob/master/atomics/${value}/${value}.md`],
          ["D3FEND", `https://d3fend.mitre.org/offensive-technique/attack/${value}/`],
        ];
      }
      case "asn":
        return [
          ["Hurricane Electric", `https://bgp.he.net/${v}`],
          ["bgp.tools", `https://bgp.tools/as/${value.slice(2)}`],
          ["IPinfo", `https://ipinfo.io/${v}`],
        ];
      case "btc":
        return [["mempool.space", `https://mempool.space/address/${v}`], ["Chainabuse", `https://www.chainabuse.com/address/${v}`]];
      case "eth":
        return [["Etherscan", `https://etherscan.io/address/${v}`], ["Chainabuse", `https://www.chainabuse.com/address/${v}`]];
      default:
        return [];
    }
  }

  /* Only network indicators need defanging; a CVE, hash or ATT&CK ID must stay as written. */
  function display({ type, value }) {
    return ["url", "domain", "ipv4", "email"].includes(type) ? defang(value) : value;
  }

  function toCSV(items) {
    // Values are defanged, and any leading formula character is neutralised for spreadsheets.
    const cell = s => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    return ["type,value_defanged,internal", ...items.map(i =>
      [cell(i.type), cell(display(i)), cell(i.internal ? "yes" : "no")].join(","))].join("\n") + "\n";
  }

  return { refang, defang, display, extract, pivots, isInternal, toCSV };
})();
if (typeof module !== "undefined") module.exports = IOC;
