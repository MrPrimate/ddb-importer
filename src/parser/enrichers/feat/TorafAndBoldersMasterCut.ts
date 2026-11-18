import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Toraf and Bolder's Master Cut. Each strike trades -5 on a melee weapon attack for an
 * effect on a hit. The penalty is a disabled effect to turn on before the attack, as with the 2014
 * Great Weapon Master; each strike's DDB action applies its own effect to the target on a hit.
 */
export default class TorafAndBoldersMasterCut extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Master Cut: Strike Penalty",
        options: {
          transfer: true,
          disabled: true,
          showIcon: 2,
          durationSeconds: null,
          expiry: null,
          description: "-5 to melee weapon attack rolls. Enable before an attack made as a Head, Torso or Leg Strike.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "-5", {
            conditions: DDBEnricherData.ChangeHelper.MELEE_WEAPON_ATTACK_FILTER,
          }),
        ],
      },
    ];
  }

}
