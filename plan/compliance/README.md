# Compliance and security

OpenTrade's risk profile is different from a typical SaaS: the main compliance questions are about UK retail trading regulation and third-party API terms of service, not multi-tenant data protection (there's one user) or SOC2-style enterprise controls (there's no enterprise customer). The main security questions center on protecting a system that holds live broker credentials and can move real money, more than on multi-tenant isolation.

| Doc | Contents |
| --- | --- |
| [uk-retail-trading-rules.md](./uk-retail-trading-rules.md) | What UK regulation actually constrains for an individual trading their own account algorithmically |
| [broker-and-data-api-terms.md](./broker-and-data-api-terms.md) | Living log of each chosen broker/data/alt-data API's terms of service, licensing, and usage restrictions |
| [security-threat-model.md](./security-threat-model.md) | What can go wrong, specific to a system holding live trading credentials, and the mitigations |
| [data-protection.md](./data-protection.md) | Personal data handling (there's one data subject: the owner), still worth getting right |

## The one framing to hold onto throughout this directory

Most compliance frameworks (SOC2, multi-tenant RBAC, data residency across customers) exist to protect *other people's* data/money from a company operating on their behalf. OpenTrade has no such third party. The compliance surface that remains, and that's genuinely non-optional, is: (1) UK law governing what an individual may do when trading their own account via automation, (2) the contractual terms of whichever third-party APIs this system calls, since violating a broker's ToS can mean account closure at a financially inconvenient moment, and (3) basic security hygiene appropriate to a system that holds credentials capable of moving real money, which matters for the owner's own protection even though there's no customer to protect.
