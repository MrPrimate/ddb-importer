import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { dropCastFallbacks, itemCastSpellName, offMidiHitPath, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Druidic Throwing Club (The Griffon's Saddlebag: Book One): a +1 club (DDB's bonus) with the Thrown
 * property (20/60 feet) that flies back to your hand after a ranged attack (Returning). While attuned
 * you know shillelagh (DDB's cast), which doesn't end when the club is thrown.
 */
export default class DruidicThrowingClub extends WeaponProperties {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; range?: Record<string, unknown> };
        system.properties = utils.addToProperties(utils.addToProperties(system.properties ?? [], "thr"), "ret");
        system.range = { ...(system.range ?? {}), value: 20, long: 60, units: "ft" };
      },
    };
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Shillelagh", atWill: true, activation: { type: "bonus", value: 1, condition: "While attuned to the club. The spell doesn't end when the club is thrown" } }])
      .map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.castFallbackActivities;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Shillelagh": { activation: { type: "bonus", value: 1, condition: "While attuned to the club. The spell doesn't end when the club is thrown" } },
    });
    // a cantrip you know, so its components apply, as a cast the importer builds ignores them
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "cast" && itemCastSpellName(activity) === "Shillelagh") foundry.utils.setProperty(activity, "spell.properties", []);
    }
    dropCastFallbacks(this, ["Shillelagh"]);
  }

}
