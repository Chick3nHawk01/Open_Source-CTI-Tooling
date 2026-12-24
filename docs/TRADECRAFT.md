# Tradecraft reference

The shared wording behind the [templates](../templates).

## Likelihood

How probable the event is. Terms and ranges follow [ICD 203](https://www.odni.gov/files/documents/ICD/ICD-203.pdf).

| Term | Probability |
|------|-------------|
| Almost no chance | 1-5% |
| Very unlikely | 5-20% |
| Unlikely | 20-45% |
| Roughly even chance | 45-55% |
| Likely | 55-80% |
| Very likely | 80-95% |
| Almost certain | 95-99% |

## Confidence

How good the evidence behind the judgement is. It is separate from likelihood, so put them in different clauses.

| Level | Typical basis |
|-------|---------------|
| High | Good evidence from several independent sources, few assumptions |
| Moderate | Credible evidence that is incomplete or could be read another way |
| Low | Thin, single-source, or conflicting evidence |

> We assess it is **likely** that the group will target our suppliers this quarter. We have **low confidence**, because this rests on one vendor report.

## Source rating (Admiralty system)

Rate the source and the information separately. A reliable source can still be wrong.

| Source reliability | | Information credibility | |
|---|---|---|---|
| A | Completely reliable | 1 | Confirmed by other sources |
| B | Usually reliable | 2 | Probably true |
| C | Fairly reliable | 3 | Possibly true |
| D | Not usually reliable | 4 | Doubtful |
| E | Unreliable | 5 | Improbable |
| F | Cannot be judged | 6 | Cannot be judged |

Five articles that cite one blog post are one source. Trace claims to the original before calling them confirmed.

## Sharing labels (TLP 2.0)

Summary only; the [FIRST standard](https://www.first.org/tlp/) is authoritative.

| Label | Who may see it |
|-------|----------------|
| TLP:RED | Named recipients only |
| TLP:AMBER+STRICT | The recipient's organisation, on a need-to-know basis |
| TLP:AMBER | The recipient's organisation and its clients, on a need-to-know basis |
| TLP:GREEN | The recipient's community, not public channels |
| TLP:CLEAR | Anyone |

## Before you look something up

A lookup can tell an adversary, or the public, what you know.

- **Search before you submit.** Look up a hash first. Uploading a file can make it available to other users of the service, including whoever wrote it.
- **Check for secrets.** URLs can contain names, tokens, and email addresses. Documents can contain your own data.
- **Know what touches the target.** Passive sources return stored records. Active tools connect to the target, and the owner can see it.
- **Keep internal names internal.** Private IP addresses and internal hostnames mean nothing to outside services.
- **Separate research from your identity.** Use an isolated browser and network for hostile sites, and get approval before using personas or criminal forums.

The console marks known cases as **Shares input** or **Touches target**. No mark means nobody has assessed the link yet, not that it is safe.

## Common failures

| Failure | Check |
|---------|-------|
| Settling on the first explanation | List at least two others, and look for evidence against yours |
| Treating vendor actor names as equal | Record which activity overlaps, and according to whom |
| Attributing by tool or IP address alone | Tools are shared and infrastructure is reused |
| Publishing old indicators | Give each a last-seen date and an expiry |
| Reporting without a recommendation | Ask what the reader should do differently |
