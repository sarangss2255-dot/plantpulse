import createOpenAPIClient from "openapi-fetch";
import type { paths } from "@plantpulse/types";

/** Options for {@link createClient}. */
export interface CreateClientOptions {
  /** Base URL of the PlantPulse API, e.g. `http://localhost:8000`. */
  baseUrl: string;
  /** Custom fetch implementation (tests inject a mock here). Defaults to global `fetch`. */
  fetchImpl?: typeof fetch;
}

/**
 * Create a typed client for the PlantPulse API.
 * Path/method arguments and response types come from the generated OpenAPI schema.
 */
export function createClient({ baseUrl, fetchImpl }: CreateClientOptions) {
  return createOpenAPIClient<paths>({
    baseUrl,
    fetch: fetchImpl ?? fetch,
  });
}
