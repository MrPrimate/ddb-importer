import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Netherese Ring of Protection (Phandelver and Below: The Shattered Obelisk): +1 to AC (DDB's) and
 * to saving throws (missing from DDB's modifiers, added to its effect). The +4 to keep hold of an
 * item in the ringed hand stays in the description.
 */
export default class NethereseRingOfProtection extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const effects = (enricher.data.effects ?? []) as I5eEffectData[];
        const effect = effects.find((candidate) => candidate.name === enricher.data.name);
        if (!effect) return;
        const changes = (foundry.utils.getProperty(effect, "system.changes") ?? []) as IActiveEffectChangeData[];
        if (changes.some((change) => change.key === "system.rolls.ability.save.bonus")) return;
        foundry.utils.setProperty(effect, "system.changes", [
          ...changes,
          DDBEnricherData.ChangeHelper.addChange("1", 20, "system.rolls.ability.save.bonus"),
        ]);
      },
    };
  }

}
