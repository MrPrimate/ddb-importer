import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, itemCast, itemCastSpellName, ownUseCastFallbacks, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crown of Horns (Forgotten Realms: Adventures in Faerûn), Myrkul's artifact. DDB's Cone of Undeath
 * (DC 18 Constitution, 4d8 necrotic in a 60-foot cone) and Fear Aura (DC 16 Wisdom, Frightened) saves
 * and its necrotic immunity are kept; the parse gave both saves the 365 days of the curse's
 * transformation as a duration, and linked the Fear Aura's Frightened to the cone too; the aura's save
 * is triggered, not an action. Myrkul's Hand casts power word kill once per dawn and Teleportation
 * casts teleport once per 7 days (its own use, restored by hand): each a cast on its own use, built
 * when DDB ships none, with a "Cast <Spell>" utility when the spell is missing from the compendium.
 */
export default class CrownOfHorns extends DDBEnricherData {

  static CASTS = ["Power Word Kill", "Teleport"];

  // DDB's two saves stay beside the casts
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const teleport = itemCast("Teleport", { perPeriod: "dawn" });
    // once per 7 days: one use with no recovery, restored by hand
    foundry.utils.setProperty(teleport, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    // the fallbacks keep the casts' limits: once per dawn, and once per 7 days restored by hand
    const [killFallback, teleportFallback] = ownUseCastFallbacks([
      { spell: "Power Word Kill", activation: { type: "action", value: 1, condition: "a Humanoid killed rises as a Wraith at the start of your next turn" } },
      { spell: "Teleport", activation: { type: "action", value: 1, condition: "not again until 7 days have passed (restore the use by hand)" } },
    ]);
    foundry.utils.setProperty(teleportFallback, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    return [
      killFallback,
      teleportFallback,
      ...(shipped.includes("Power Word Kill") ? [] : [itemCast("Power Word Kill", { perPeriod: "dawn" })]),
      ...(shipped.includes("Teleport") ? [] : [teleport]),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the casts' and fallbacks' own uses survive a re-import (Teleport's 7 days)
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          // fresh object: the parser's activities can share their duration
          activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
          activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
          // the parsed saves miss the attunement gate enricher-built activities get
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          // the parser links the text's Frightened to every save; the cone only deals damage
          if (activity.name === "Cone of Undeath") {
            (activity as { effects?: unknown[] }).effects = [];
            foundry.utils.setProperty(activity, "damage.onSave", "half");
          }
          if (activity.name === "Fear Aura") {
            activity.activation = {
              type: "special",
              value: null,
              condition: "A creature enters the 60-foot aura for the first time on a turn or starts its turn there (a Bonus Action turns the aura on or off)",
              override: true,
            } as I5eActivity["activation"];
          }
        }
      },
    };
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, CrownOfHorns.CASTS);
    // a cast DDB ships carries no limit of its own: once per dawn, and Teleport's one use restored by hand
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      const spell = itemCastSpellName(activity);
      if (!CrownOfHorns.CASTS.includes(spell)) continue;
      const recovery = spell === "Teleport" ? [] : [{ period: "dawn", type: "recoverAll" }];
      activity.uses = { spent: activity.uses?.spent ?? 0, max: "1", recovery } as I5eActivity["uses"];
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Power Word Kill": { activation: { type: "action", value: 1, condition: "While wearing the crown; a Humanoid killed rises as a Wraith at the start of your next turn" } },
      "Teleport": { activation: { type: "action", value: 1, condition: "While wearing the crown; not again until 7 days have passed (restore the use by hand)" } },
    });
  }

}
