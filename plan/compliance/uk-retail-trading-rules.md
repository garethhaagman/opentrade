# UK retail trading rules

This is a planning-stage orientation, not legal advice; verify current rules (they change) against the FCA's own published guidance and, if the stakes warrant it, a qualified advisor, before relying on any of this for a real live deployment. The purpose of this doc is to make sure the system's design doesn't paint the owner into a position where a regulatory constraint is discovered only after building something incompatible with it.

## Who regulates what here

The **FCA (Financial Conduct Authority)** regulates UK investment firms and the brokers/platforms an individual uses, not the individual's own personal trading activity directly, in the way it would regulate a firm managing other people's money. A UK individual trading their own account through a properly FCA-authorised (or equivalently, legally operating in the UK) broker, using that broker's own order-submission API, is generally in the same regulatory position as using that broker's app or website; the automation itself is not the thing being regulated, the brokerage relationship is.

**The load-bearing requirement this puts on OpenTrade**: the broker chosen in [../trading/broker-selection.md](../trading/broker-selection.md) must itself be properly authorised to serve UK retail clients, and its API terms must not prohibit automated order submission for retail accounts (some brokers' terms treat algorithmic trading differently, particularly around what counts as "market making" or requires separate registration at scale). Verify this specifically for the chosen broker, don't assume it from general principle.

## Where this could become "something else" if scope expands

| Activity | When it stops being "an individual trading their own account" |
| --- | --- |
| Trading your own money, your own decisions | Baseline, not regulated as a firm |
| Managing money on behalf of others, even informally (friends, family funds pooled in) | Likely crosses into regulated investment management/advice; **explicitly out of scope, never add this without separate legal review** |
| Running a strategy that could be construed as providing signals/advice to others (e.g. publishing live AI-found signals publicly) | Potential regulated-advice territory depending on specifics; if OpenTrade is ever open-sourced as a tool others run themselves (as opposed to a service that trades on their behalf), that's a materially different position than operating a shared signal-distribution service |
| High trade frequency/volume crossing into what a regulator or broker classifies as "professional" activity | Some brokers reclassify accounts exceeding certain thresholds; check the specific broker's professional-client criteria, since professional classification can mean losing certain retail protections (see below) |

## Retail protections worth knowing (and not accidentally forfeiting)

- **FSCS protection** (UK deposit/investment protection scheme) typically requires keeping retail client status with an FCA-authorised firm; verify the chosen broker provides this and that nothing about the account setup (e.g. opting into "elective professional" status for some other reason) forfeits it unintentionally.
- **Negative balance protection** on leveraged products (if ever used, see [../trading/strategy-scope.md](../trading/strategy-scope.md)'s current no-derivatives scope) is a retail-client protection that may not apply to professional accounts.

## Tax

UK capital gains tax and stamp duty (0.5% on most UK equity purchases, already accounted for in [../backtesting/fill-simulation.md](../backtesting/fill-simulation.md)'s transaction cost model) apply to trading profits/transactions in the standard way; an ISA/SIPP wrapper, if the broker and chosen instrument universe support algorithmic trading within one, would materially change the tax picture and is worth evaluating in [../trading/broker-selection.md](../trading/broker-selection.md)'s checklist, but isn't assumed here.

## Action item

Before the first live (not sandbox) deployment, re-verify this entire document against current FCA guidance and the specific chosen broker's current terms, and record the broker's actual regulatory status (FCA reference number, client categorization) here.
