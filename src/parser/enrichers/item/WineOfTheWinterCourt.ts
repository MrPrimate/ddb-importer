import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Wine of the Winter Court (Book of Ebon Tides): for 1 hour, Disadvantage on Charisma checks, immunity
 * to being charmed, and your proficiency bonus added to Wisdom saving throws (doubled if you already
 * add it). DDB's effect added your Wisdom modifier instead; adding the proficiency bonus as a save
 * bonus gives both cases.
 */
export default class WineOfTheWinterCourt extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const effect of enricher.data.effects ?? []) {
          const changes = foundry.utils.getProperty(effect, "system.changes") as IActiveEffectChangeData[] | undefined;
          for (const change of changes ?? []) {
            if (change.key === "system.abilities.wis.save.roll.bonus" && change.value === "@abilities.wis.mod") change.value = "@prof";
          }
        }
      },
    };
  }

}
