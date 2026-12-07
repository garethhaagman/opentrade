# Data protection

## Why this still matters with one user

UK GDPR applies to personal data regardless of how many data subjects exist; "it's just me" doesn't exempt the system, though it does make the practical risk and remediation burden far smaller than a multi-user product's. This doc exists mainly so good habits are built in from the start, in case the system is ever opened up to other users, and because some of this (broker KYC data, in particular) is genuinely sensitive regardless of user count.

## What personal data this system actually holds

| Data | Where | Sensitivity |
| --- | --- | --- |
| Owner's identity/contact info (Better Auth user record) | Postgres | Standard account data |
| Broker account linkage (account ID, not full KYC documents, which stay with the broker) | Postgres, encrypted credential reference (see [../infra/environments-and-secrets.md](../infra/environments-and-secrets.md)) | Sensitive: identifies a financial account |
| Trading history, balances, P&L | Postgres | Sensitive: financial data about an identifiable person |
| Any alt-data incidentally containing personal data about third parties (e.g. scraped social posts mentioning named individuals, see [../data/alternative-data.md](../data/alternative-data.md)) | Object storage, pre/post-enrichment | Possible third-party personal data; handle per the source's own ToS and avoid retaining or displaying it beyond what the trading signal actually needs |

## Minimum practice

- Encryption at rest for anything in the "sensitive" rows above (see [../infra/self-hosting-tradeoffs.md](../infra/self-hosting-tradeoffs.md)'s backup encryption, [../data/object-storage-layout.md](../data/object-storage-layout.md)'s bucket encryption).
- No broker KYC documents (ID scans, proof of address) stored by OpenTrade itself; that data stays with the broker as part of the brokerage relationship, OpenTrade only stores what it needs operationally (account ID, API credential reference).
- If alt-data ever incidentally captures third-party personal data (a named individual in a scraped social post), don't retain or display more of it than the enrichment pipeline's structured output actually needs (see [../data/custom-datasets-and-enrichment.md](../data/custom-datasets-and-enrichment.md)); extract the structured signal (sentiment, entity type) and avoid long-term storage of the raw personal content where the source's license permits deletion.
- The owner, as the sole data subject, retains full access/export/delete capability over their own data trivially (it's their own system), satisfying the substance of subject-access-request rights without needing to build a formal request-handling process that would only matter at multi-user scale.

## If this ever becomes multi-user

Revisit this entire document before onboarding a second user under any model (even a friend running their own instance pointed at shared infrastructure): that changes the system from "one person's own data" to "a data controller holding another identifiable person's financial data," which is a materially different compliance posture requiring proper lawful-basis documentation, a real privacy policy, and likely the multi-tenant isolation patterns this plan currently and deliberately omits (see [compliance/README.md](./README.md)).
