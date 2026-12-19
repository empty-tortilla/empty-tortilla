/**
 * Minimal stub for jest-environment-node.
 * @stencil/core/testing imports this at module load time for its Jest integration.
 * Since we run tests with vitest (not Jest), this class is never instantiated.
 */
class JestEnvironmentNode {
  async setup() {}
  async teardown() {}
  getVmContext() {
    return null;
  }
  async handleTestEvent() {}
}

module.exports = JestEnvironmentNode;
