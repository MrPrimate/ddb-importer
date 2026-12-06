import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shield, +1 (Guardian) (Legends of Greyhawk: Elemental Evil Rising): +1 AC and +2 initiative, the
 * initiative bonus only while the bearer isn't incapacitated. DDB's initiative modifier has no
 * restriction text, so the effect generator emits it ungated; the change is gated here instead.
 */
export default class GuardianShield extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const ChangeHelper = DDBEnricherData.ChangeHelper;
        for (const effect of enricher.data.effects ?? []) {
          const changes = foundry.utils.getProperty(effect, "system.changes") as IActiveEffectChangeData[] | undefined;
          for (const change of changes ?? []) {
            if (change.key !== "system.attributes.init.roll.bonus") continue;
            change.conditions = ChangeHelper.conditions(ChangeHelper.notStatusFilter("incapacitated"));
          }
        }
      },
    };
  }

}
