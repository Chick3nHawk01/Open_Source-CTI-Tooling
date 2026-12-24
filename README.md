# CTI Bookmarks

Open source cyber threat intelligence resources, organised by intelligence level and by **the job you do**. There is nothing to install.

| I want to... | Open |
|---|---|
| Find the right tool for my role | [`cti-bookmarks-console.html`](cti-bookmarks-console.html), then choose **My role** |
| Look up indicators from an alert or report | The same file, then **IOC lookup** |
| See a short starter kit for my role | [docs/ROLES.md](docs/ROLES.md) |
| Write a report, alert, hunt, or requirement | [templates/](templates) |
| Check likelihood, confidence, or TLP wording | [docs/TRADECRAFT.md](docs/TRADECRAFT.md) |
| Import everything into my browser | [`cti-bookmarks.html`](cti-bookmarks.html) |

Download the HTML files and open them locally. GitHub shows their source instead of running them.

## Roles covered

SOC and triage, threat hunting, detection engineering, incident response, malware analysis, vulnerability intelligence, threat actor analysis, cybercrime and dark web, fraud and brand protection, strategic and geopolitical, ICS/OT, cloud and identity, CTI engineering, red team, and CTI leadership.

## The console

- **My role** filters the bookmarks and shows starter links, questions to answer, and templates. Share a view by adding the role to the address, for example `#role=vuln`.
- **IOC lookup** pulls IPs, domains, URLs, hashes, CVEs, ATT&CK IDs, ASNs, emails, and crypto addresses out of pasted text, defanged or not, and links each one to existing public records. Private addresses are never linked out.
- **Warnings** mark services that may share what you submit, or that connect to the target.
- **Stars** stay in your browser. Use Export and Import to move them.
- **Privacy:** the page makes no network requests of its own. Only the links you open leave your machine.
- **Shortcuts:** `/` search, `i` IOC lookup, `s` starred, `d` theme, `?` help.

## Contributing

Edit [`data/bookmarks.json`](data/bookmarks.json), then run `python scripts/build.py`. Details are in [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).

## Index

<!-- index:start -->
### Operational

Active campaigns, live feeds, and day-to-day situational awareness.

- **National CERTs & Advisories 🏛️** (14): government and national CERT advisory feeds (NCSC, CISA, ENISA, BSI, ACSC, CCCS, NCSC NZ) plus ISAC directories for sector-based sharing
- **Adversary Intelligence 🌐** (18): actor profile databases, alias cross-referencing, APT mapping projects, and tool matrices tracking who's using what
- **Ransomware Intelligence 🔒** (17): leak site trackers, victim indexes, decryptor repositories, and countermeasure tracking specific to ransomware crews
- **IoC Feeds & Sharing 🎱** (18): live indicator feeds (abuse.ch, OTX, Emerging Threats) and open MISP-compatible feed lists
- **Situational Awareness & News 🗺️** (9): daily security news, incident journalism, and independent CTI analysis blogs
- **Monthly Threat Reports ⏱️** (6): recurring vendor threat briefings and pulse reports
- **Fraud, Brand & Financial Crime 💳** (4): fraud tradecraft, phishing trends, cryptocurrency abuse reports, and cybercrime loss data

### Tactical

Detection, hunting, and how specific techniques work.

- **Frameworks & Methodology ⚙️** (15): ATT&CK and its extended family (D3FEND, CAR, CAPEC, Engage), the Diamond Model, Kill Chain, and CTI fundamentals
- **Detection Engineering 🚨** (16): Sigma/YARA rule repositories, SIEM use-case marketplaces, and detection validation tooling (Atomic Red Team)
- **Threat Hunting 🐾** (8): hunt playbooks, beaconing detection, and network monitoring tools
- **TTP & Technique References 📖** (14): living-off-the-land binary/driver/library catalogues (LOLBAS, GTFOBins, LOLDrivers, Hijack Libs) and technique lookup sites
- **Exploitation & Offensive Technique References 💣** (8): exploit databases, shellcode, payload, and reverse-shell references used to understand attacker tradecraft
- **Datasets & Adversary Emulation Logs 🗃️** (4): public datasets and replayed emulation logs for testing detections
- **Vendor Threat Research 🔬** (14): the major vendor threat intel blogs (Talos, Mandiant, Unit42, Securelist, CrowdStrike, and more) plus report libraries
- **Cloud, Identity & Supply Chain Threats ☁️** (6): cloud intrusion tradecraft, incident databases, emulation tooling, and malicious open source packages
- **ICS/OT & Embedded Threats 🏭** (3): industrial control system and embedded device threat models and advisories

### Strategic

Landscape trends, geopolitics, governance, and running a CTI programme.

- **Annual & Landscape Reports 📊** (10): the flagship yearly reports (DBIR, ENISA Threat Landscape, M-Trends, X-Force, Digital Defense Report)
- **Geopolitics & Policy 🌍** (13): think tank research, cyber law toolkits, nation-state operations breakdowns, and sanctions trackers
- **Risk, Governance & Standards 📜** (17): control frameworks and standards (NIST CSF, CIS Controls, ISO 27001, PCI DSS, Essential Eight, IT-Grundschutz) and CTI capability frameworks (FIRST, CREST, STIX/TAXII)
- **Influence Operations & Disinformation 📣** (3): frameworks and case data for foreign information manipulation and interference (FIMI)
- **CTI Programme Management 🧱** (6): requirements, maturity models, sharing rules, and benchmarks for running an intelligence function

### Tools

Analysis platforms, grouped by what they do.

- **IP, URL & Domain Analysis 🔎** (30): reputation lookups, sandboxed URL rendering, and IP/ASN enrichment
- **DNS & Infrastructure Pivoting 🕸️** (18): passive DNS, certificate transparency, and domain permutation/typosquat tools
- **File & Malware Analysis ☣️** (20): sandboxes, sample repositories, and static/dynamic analysis tooling
- **Phishing & Email Analysis 🎣** (9): header analysis, SPF/DKIM/DMARC inspection, and phishing kit trackers
- **Vulnerability & Exploit Intelligence 🩹** (21): CVE/CWE databases, exploitation scoring (EPSS), and 0-day tracking
- **Dark Web & Exposure Monitoring 🕶️** (17): breach checkers, onion service directories, and darknet OSINT tooling
- **Internet Scanning & Attack Surface 🛰️** (9): Shodan/Censys-style scanners and secret-leak detection
- **OSINT & Investigation 🔍** (19): general-purpose OSINT toolkits, enumeration tools, and archiving services
- **Threat Intelligence Platforms (TIPs) 🧩** (10): MISP, OpenCTI, TheHive/Cortex, and related knowledge-management platforms
- **Reporting & Analytic Tradecraft ✍️** (10): report templates, analytic standards (ICD 203), and tradecraft training material
- **Technical References 📚** (13): encyclopedic lookups (HTTP codes, TLDs, file signatures, Windows APIs, syscalls) used while investigating
- **Learning, Labs & Skill-Building 🧠⬆️** (6): free labs, gamified projects, and certification study resources
- **AI-Assisted CTI & Agent Security 🤖** (5): emerging tooling for AI-assisted analysis and securing AI agents themselves
- **Curated Resource Lists 📑** (9): meta-collections and "awesome-list" style repositories covering OPSEC, ICS/OT, mobile threat intel, certifications, forensics, and incident response, for further reading beyond what's bookmarked directly
- **CTI Engineering & Automation ⚙️** (4): libraries and services for moving intelligence between platforms, feeds, and detections
- **Incident Response & Forensics 🚒** (3): endpoint collection and log triage tooling for turning incidents into intelligence
<!-- index:end -->
