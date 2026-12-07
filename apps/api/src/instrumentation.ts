/**
 * OTEL bootstrap -- must be the first import in main.ts (before Nest/Express
 * load) so auto-instrumentation can patch http/express/pg/ioredis. Spans only
 * export when OTEL_EXPORTER_OTLP_ENDPOINT is set; otherwise this is a no-op.
 * See plan/standards/observability.md.
 */
const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;

if (otlpEndpoint) {
  // Mocked for scaffold purposes: real wiring constructs a NodeSDK from
  // @opentrade/observability with OTLPTraceExporter pointed at otlpEndpoint,
  // service name "opentrade-api", and starts it here.
  console.log(`[instrumentation] OTEL export enabled -> ${otlpEndpoint}`);
} else {
  console.log("[instrumentation] OTEL_EXPORTER_OTLP_ENDPOINT unset, tracing disabled");
}
