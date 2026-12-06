import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Phial of Stoutmilk (One-Shot Wonders: Holiday Adventure Pack): for 1 hour, +2 Strength and
 * Constitution (DDB's drink effect), and bludgeoning damage you take is reduced by 1d4. dnd5e's damage
 * modification amounts only take fixed values (a dice formula evaluates to 0), so the reduction is an
 * inline roll in the effect's description.
 */
export default class PhialOfStoutmilk extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const effect of enricher.data.effects ?? []) {
          if (effect.transfer) continue;
          const changes = (foundry.utils.getProperty(effect, "system.changes") ?? []) as IActiveEffectChangeData[];
          if (!changes.some((change) => change.key.startsWith("system.abilities."))) continue;
          foundry.utils.setProperty(effect, "description", "Your Strength and Constitution scores increase by 2. Whenever you take Bludgeoning damage, reduce it by [[/roll 1d4]].");
        }
      },
    };
  }

}
