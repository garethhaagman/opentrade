# Numeric and money data

This is the single most consequential standards doc in the repo for a trading system: a rounding bug or a silently-truncated integer here is a financial bug, not a cosmetic one.

## Core rule

Use JSON numbers by default. Use JSON strings only when the value requires exact representation or is not genuinely numeric data. **Never stringify a number just to sidestep floating-point concerns**: that trades a real precision rule for a superstition, and breaks the "same field, same type, every response" guarantee.

## When to use each type

| Data type / use case | Must use |
| --- | --- |
| Share quantities (whole shares) | Number (integer) |
| Fractional quantities (fractional share support, crypto if ever added) | String (exact decimal) |
| Prices, P&L, account balances | String (exact decimal) or integer minor units, **never** float |
| Percentages and ratios (e.g. strategy return %, Sharpe ratio) | Number |
| Timestamps | ISO 8601 string, always UTC, always explicit offset |
| Integers within ±(2⁵³ − 1) | Number |
| Integers outside ±(2⁵³ − 1) | String |
| Identifiers (`strat_...`, `ord_...`, `dep_...`) | **String** (always, even if the underlying value is numeric) |

The ±(2⁵³ − 1) boundary is the JavaScript/IEEE 754 safe-integer limit: any client parsing with a double-precision float (JS, and most JSON parsers generally) silently loses precision past that point.

## Money and quantities: the actual rule

Prices and cash amounts are represented as **decimal strings** (`"134.52"`) in API payloads, and as `Decimal` (Python: `decimal.Decimal`; TypeScript: a fixed-point decimal library, e.g. `decimal.js`, never the native `number` type) everywhere they're computed, stored, or compared. This applies to:

- Order prices, limit/stop prices
- Fill prices and quantities
- Account balances, buying power, margin
- Realized/unrealized P&L
- Backtest equity curves and performance figures reported to the user

Internally in the database, store money as either a decimal/numeric column type (Postgres `NUMERIC`) or integer minor units (pence, for GBP cash balances) depending on the field; never `FLOAT`/`DOUBLE PRECISION` for anything that represents money. ArcticDB-stored market data (OHLCV bars, ticks) is the one deliberate exception: raw market data is stored as floating point (this is standard practice for price series and matches every data vendor's own representation), but anything derived from it that represents an actual position, order, or account value is converted to `Decimal` at the boundary where it stops being "a market data series" and starts being "money OpenTrade is responsible for." See [../data/arcticdb-schema.md](../data/arcticdb-schema.md).

## Rules

1. Never stringify ordinary numbers: quantities of whole shares, percentages, ratios are JSON numbers, full stop.
2. Never return unsafe integers (outside ±(2⁵³ − 1)) as JSON numbers: serialize as a string.
3. Never rely on floating-point arithmetic for exact decimal calculations involving money: use `Decimal` (Python) or a fixed-point decimal type (TypeScript).
4. Never treat identifiers as numbers, even all-digit ones.
5. Keep the type consistent per field across every response: a field must never alternate between number and string depending on its value.
6. Never return `NaN` or `Infinity`: neither is valid JSON (this can genuinely happen with derived metrics like Sharpe ratio on a zero-variance series; define and document the sentinel, e.g. `null`, for that case explicitly rather than letting it leak through).

## Examples

Correct:

```json
{
  "quantity": 100,
  "price": "134.52",
  "realized_pnl": "-42.10",
  "sharpe_ratio": 1.84,
  "account_balance_minor": 1053420,
  "order_id": "ord_01h9x..."
}
```

Incorrect:

```json
{
  "quantity": "100",
  "price": 134.52,
  "realized_pnl": -42.099999999999994,
  "order_id": 19283746
}
```

## Lint enforcement

Mirror Wire's `no-numeric-id` pattern in `@opentrade/eslint-plugin-api`: flag any DTO property named like an ID typed as `number`. Add an OpenTrade-specific rule, `no-float-money`, flagging any field named like a price/balance/pnl field (`price`, `*_price`, `balance`, `*_pnl`, `amount`) typed as `number` instead of a decimal string type, once the plugin exists.

## References

- [RFC 8259: JSON, §6 Numbers](https://www.rfc-editor.org/rfc/rfc8259.html)
- [RFC 7493: I-JSON, §2.2](https://www.rfc-editor.org/rfc/rfc7493.html)
