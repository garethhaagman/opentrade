# Alternative data

Explicitly a **later-phase** ambition, not a day-one requirement (see [../product/roadmap.md](../product/roadmap.md)): the system should be architected so alt-data sources slot into the same pipeline/storage pattern as market data, without needing a redesign, but the first working version of OpenTrade should prove itself on price/volume data and fundamentals before adding satellite imagery or social data complexity.

## Candidate categories

| Category | Example use as a signal | Realistic access for an individual? |
| --- | --- | --- |
| Satellite imagery | Retail parking lot occupancy, shipping/port activity, agricultural yield estimates | Several providers sell processed/derived indices at retail-accessible (if not cheap) pricing; raw imagery processing is a significant undertaking better consumed as a pre-processed vendor product than built from scratch |
| Social media (e.g. public posts/sentiment) | Sentiment shift ahead of a known catalyst, retail attention spikes | API access terms vary significantly and change over time; must be re-verified against current ToS before building a pipeline, not assumed from memory, see [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md) |
| News/filings text | Event detection, sentiment, structured extraction (see [custom-datasets-and-enrichment.md](./custom-datasets-and-enrichment.md)) | Reasonably accessible via public APIs or regulatory filing systems (e.g. company filing feeds); good first alt-data source given lower cost/complexity than imagery |
| Web-scraped data (prices, job postings, app rankings, etc.) | Various company-specific proxies for demand/activity | Legally and ToS-dependent on the specific site; scraping must respect robots.txt and site ToS, see [../compliance/README.md](../compliance/README.md) |

## Why news/filings text is the realistic starting point

Of the above, structured text (news headlines, company filings) is the best first alt-data source to build: access is comparatively straightforward, licensing is usually clearer, and it's the most natural fit for the LLM-enrichment pipeline described in [custom-datasets-and-enrichment.md](./custom-datasets-and-enrichment.md) (extract structured sentiment/event-type/entity data from unstructured text via structured LLM output). Satellite imagery and raw social firehose access are higher cost, higher complexity, and higher legal-ambiguity; revisit once the enrichment pipeline and at least one alt-data source are proven out.

## Storage

Raw alt-data lands in `opentrade-altdata/` in object storage (see [object-storage-layout.md](./object-storage-layout.md)); LLM-enriched structured output (sentiment scores, extracted entities, classified event types) writes to Postgres as queryable rows, and, where the output is naturally a time series per symbol, also to a dedicated ArcticDB `features` symbol so strategies can join it against price data the same way they'd join any other feature (see [arcticdb-schema.md](./arcticdb-schema.md)).

## Licensing discipline

Every alt-data source's terms of use must be read and recorded (in [../compliance/broker-and-data-api-terms.md](../compliance/broker-and-data-api-terms.md)) before a pipeline is built against it, specifically checking: is redistribution/display in the OpenTrade UI permitted, is use for trading-decision purposes permitted (some free/cheap tiers explicitly exclude commercial or trading use even for an individual), and are there retention/deletion obligations. This is the category of data source most likely to have a restrictive ToS that isn't obvious from pricing pages alone.
