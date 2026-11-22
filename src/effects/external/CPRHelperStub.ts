import { logger } from "../../lib/_module";

/**
 * Stand-in for the removed Cauldron of Plentiful Resources helper, kept so macros that still reach
 * DDBImporter.lib.CPRHelper / ChrisPremadesHelper get a warning instead of a TypeError.
 *
 * The integration never ran on Foundry 14 (Cauldron of Plentiful Resources has no v14 release), so
 * no caller can depend on what it returned. Coven's Automation Toolkit now applies automations
 * itself, after DDB Importer has finished, from the ddb-importer.munchComplete and
 * ddb-importer.characterProcessDataComplete hooks.
 */
const CPRHelperStub: Record<string, (...args: unknown[]) => undefined> = new Proxy({}, {
  get(_target, property) {
    // keep the stub from looking like a thenable or a primitive to anything inspecting it
    if (typeof property === "symbol" || property === "then") return undefined;
    return () => {
      logger.warn(`DDBImporter CPRHelper.${property} has been removed: the Cauldron of Plentiful Resources integration did not work on Foundry 14 and has been replaced by Coven's Automation Toolkit, which applies its automations after DDB Importer imports.`);
      return undefined;
    };
  },
});

export default CPRHelperStub;
