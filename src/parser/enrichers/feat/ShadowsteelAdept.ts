import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Shadowsteel Adept. The curse spells come from DDB. Shadowsteel's Bite only applies
 * while you hold your Shadowsteel Focus, which nothing on the actor marks, so the +1 to spell
 * attacks and save DCs is a toggle. Shadowsteel Weapon belongs on the focus weapon itself.
 */
export default class ShadowsteelAdept extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadowsteel's Bite",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.rolls.attack.msak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.rolls.attack.rsak.bonus"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.bonuses.spell.dc"),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While holding your Shadowsteel Focus, +1 to spell attack rolls and to the saving throw DCs of your spells.",
        },
      },
    ];
  }

}
