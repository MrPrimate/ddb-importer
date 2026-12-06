import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Injector's Crossbow (Monsters of Drakkenheim), hand, light and heavy: +1 (DDB's), ignores
 * Loading (DDB's modifier for it is not applied, so the property is removed) and needs no free hand
 * to load (described on the attack). Once per turn, a ranged hit with it can apply one poison: Virulent, an extra 2d6 Poison
 * damage (DDB's restricted attack, now a damage activity); Weakening, a DC 15 Constitution save or
 * Weakened, and Immobilizing, a DC 15 Strength save or Immobilized (DDB's saves), each until the
 * start of your next turn. Weakened and Immobilized are Monsters of Drakkenheim conditions, applied
 * as named effects describing them.
 */
export default class InjectorsCrossbow extends DDBEnricherData {

  static CONDITION = "Once per turn, when you hit a creature with a ranged attack using this crossbow, apply one poison";

  static SAVES: Record<string, string> = { Weakening: "Weakened", Immobilizing: "Immobilized" };

  // keeps the Weakening and Immobilizing saves parsed from the description beside Virulent
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty("Virulent", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["poison"] })],
        condition: `${InjectorsCrossbow.CONDITION}: the target takes an extra 2d6 Poison damage`,
        range: { value: null, units: "spec", special: "The creature you hit" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.data.type !== "weapon") return null;
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: Iterable<string>; activities?: Record<string, I5eActivity> };
        system.properties = Array.from(system.properties ?? []).filter((property) => property !== "lod");
        const attack = Object.values(system.activities ?? {}).find((activity) => activity.type === "attack");
        if (attack && !attack.activation?.condition) {
          attack.activation = { ...(attack.activation ?? { type: "action", value: 1 }), condition: "Ignores Loading; you don't need a free hand to load it", override: true } as I5eActivity["activation"];
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return Object.entries(InjectorsCrossbow.SAVES).map(([activity, condition]) => ({
      name: condition,
      activityMatch: activity,
      options: {
        transfer: false,
        expiry: "sourceStart",
        durationSeconds: null,
        description: `${condition} until the start of the crossbow wielder's next turn, a Monsters of Drakkenheim condition, applied by hand: see the book for its rules.`,
      },
    }));
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const [id, activity] of Object.entries(activities)) {
      if ((activity.name ?? "").startsWith("Restriction:")) {
        delete activities[id];
        continue;
      }
      if (activity.type !== "save" || !InjectorsCrossbow.SAVES[activity.name ?? ""]) continue;
      activity.activation = { type: "special", value: null, condition: InjectorsCrossbow.CONDITION, override: true };
      activity.range = { value: null, units: "spec", special: "The creature you hit", override: true };
      activity.target = { override: true, affects: { count: "1", type: "creature" }, template: {} } as I5eActivity["target"];
      activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
      // the poisons are the attuned crossbow's magic, as Virulent is; the unchosen root has no attunement gate
      if (this.data.type === "weapon") foundry.utils.setProperty(activity, "visibility.requireMagic", true);
    }
  }

}
