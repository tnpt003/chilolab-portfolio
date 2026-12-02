// The Worker tests use the same import hook as the build check; it lives in
// scripts/ so the Docker image (which copies scripts/, not tests/) has it.
import '../../scripts/worker-imports.mjs';
