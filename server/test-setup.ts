// Loads the app's .env into process.env for the test run, so modules that read
// env at import time (server/_core/env.ts) can be imported by unit tests.
import "dotenv/config";
