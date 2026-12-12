import _Warlord from "./_Warlord";
import { damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Noble's Presence level 11. Creatures of the warlord's choice within 30 feet deal an extra 1d4
 * Radiant damage when they hit with a weapon attack. The damage activity rolls it by hand; "Place
 * Aura" places a 30 foot emanation applying the weapon damage bonus to allies inside, and with Aura
 * Effects the same bonus is a passive aura on the warlord. Both include the warlord, who can choose
 * themself, as the placed region's ally filter already does.
 */
export default class InspiredZeal extends _Warlord {

  static AURA = "Inspired Zeal";

  // a damage rule filtered to weapon attacks: dnd5e gives an Unarmed Strike the mwak action type,
  // so the mwak / rwak bonus paths would also add the die to unarmed hits
  static changes(): IActiveEffectChangeData[] {
    return [
      _Warlord.ChangeHelper.ruleBonusChange("damage", "1d4[radiant]", { conditions: [_Warlord.ChangeHelper.WEAPON_ATTACK_FILTER] }),
    ];
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You or a creature of your choice within 30 feet hits with a weapon attack",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 1, denomination: 4, types: ["radiant"] })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: { name: "Place Aura", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilInspZealAura" },
        build: { generateConsumption: false },
        overrides: {
          activationType: "special",
          targetType: "ally",
          rangeSelf: true,
          noConsumeTargets: true,
          data: {
            target: targetPatch({
              template: templatePatch({ contiguous: false, type: "radius", size: "30", units: "ft" }),
            }),
            behaviors: [
              _Warlord.BehaviorHelper.applyEffect({
                effects: InspiredZeal.AURA,
                auraeffectsNever: true,
              }),
            ],
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: InspiredZeal.AURA,
        standalone: true,
        auraeffectsNever: true,
        changes: InspiredZeal.changes(),
        options: {
          description: "+1d4 Radiant damage on weapon hits while within 30 feet of the warlord.",
        },
      },
      {
        name: InspiredZeal.AURA,
        auraeffectsOnly: true,
        changes: InspiredZeal.changes(),
        options: {
          transfer: true,
          description: "You and allies within 30 feet deal an extra 1d4 Radiant damage when you hit with a weapon attack.",
        },
        daeStackable: "noneNameOnly",
        auraeffects: {
          applyToSelf: true,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: "30",
          disposition: 1,
          evaluatePreApply: true,
          overrideName: "",
          script: "",
        },
      },
    ];
  }
}
