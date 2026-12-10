import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Blade of Broken Mirrors, an Arm of the Betrayers (Explorer's Guide to Wildemount; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text). Dormant: +1 (DDB's), Abyssal,
 * returns after a ranged attack, and an action takes the form of a humanoid it has killed (an
 * action, or death, reverts it). Awakened: +2, and fabricate, hallucinatory terrain, major image and
 * phantasmal killer (save DC 15) each once per dawn. Exalted: +3, DC 17, and an action turns the
 * wielder invisible until they let go, attack, cast a spell forcing a save, or end it as a bonus
 * action.
 */
export default class BladeOfBrokenMirrors extends WeaponProperties {

  static SPELLS = ["Fabricate", "Hallucinatory Terrain", "Major Image", "Phantasmal Killer"];

  static INVISIBLE = "Turn Invisible";

  get dc(): number {
    return this.stage >= 2 ? 17 : 15;
  }

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Mirror Form", {
        activationType: "action",
        condition: "While holding the dagger: take the form of any humanoid the blade remembers killing; your statistics other than size don't change. An action, or dying, reverts it",
      }),
      ...(this.stage >= 1
        ? BladeOfBrokenMirrors.SPELLS
          .filter((spell) => !shipped.includes(spell))
          .map((spell) => itemCast(spell, { dc: this.dc, perPeriod: "dawn" }))
        : []),
      ...(this.stage >= 2
        ? [itemFeature(BladeOfBrokenMirrors.INVISIBLE, { activationType: "action", condition: "While holding the dagger", effects: true })]
        : []),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 1) return;
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: BladeOfBrokenMirrors.SPELLS, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(BladeOfBrokenMirrors.SPELLS.map((spell) => [
      spell,
      { dc: this.dc, activation: { type: "action", value: 1, condition: "While holding the dagger" } },
    ])));
  }

  // each spell has its own once-per-dawn use; DDB's shipped spells arrive as a pooled item use
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, ...this.noItemUses };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stage < 2) return [];
    return [
      {
        name: "Blade of Broken Mirrors: Invisible",
        activityMatch: BladeOfBrokenMirrors.INVISIBLE,
        statuses: ["Invisible"],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You and anything you wear or carry are invisible until you stop holding the dagger, attack, cast a spell that forces a creature to make a saving throw, or use a bonus action to become visible.",
        },
      },
    ];
  }

}
