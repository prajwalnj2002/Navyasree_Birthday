import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache bucket: the site has no ISR or revalidation, so nothing needs R2 (keeps it on the free plan).
export default defineCloudflareConfig();
